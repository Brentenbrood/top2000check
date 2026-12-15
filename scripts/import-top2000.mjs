#!/usr/bin/env node
/**
 * Converts the NPO Radio 2 Top 2000 workbook into the compact JSON dataset
 * consumed by the app and the matching tests.
 *
 * Usage: npm run import:data
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import readXlsxFile from "read-excel-file/node";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SOURCE_FILE = "NPORADIO2TOP2000-2026.xlsx";
const SOURCE_PATH = path.join(ROOT, SOURCE_FILE);
const OUT_DIR = path.join(ROOT, "data", "top2000");
const OUT_PATH = path.join(OUT_DIR, "2026.json");
const EXPECTED_COUNT = 2000;
const EXPECTED_HEADERS = ["Notering", "Titel", "Artiest", "Jaartal"];

function fail(message) {
  console.error(`\n✗ Top 2000 import failed: ${message}\n`);
  process.exit(1);
}

function clean(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function duplicateKey(title, artist) {
  const norm = (value) =>
    String(value)
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  return `${norm(title)}||${norm(artist)}`;
}

const buffer = await readFile(SOURCE_PATH);
const sha256 = createHash("sha256").update(buffer).digest("hex");
let sheets;
try {
  sheets = await readXlsxFile(buffer);
} catch (error) {
  fail(`could not read the workbook (${error instanceof Error ? error.message : "unknown error"})`);
}
const firstSheet = sheets[0];
if (!firstSheet) fail("the workbook has no sheets");
const sheetName = firstSheet.sheet;
const rows = firstSheet.data;

const titleRow = clean(rows[0]?.[0]);
const editionMatch = titleRow.match(/editie\s+(20\d{2})/i) ?? titleRow.match(/(20\d{2})\s*$/);
if (!editionMatch) fail(`could not determine edition from title row "${titleRow}"`);
const edition = Number(editionMatch[1]);

const headers = (rows[1] ?? []).map(clean);
if (JSON.stringify(headers) !== JSON.stringify(EXPECTED_HEADERS)) {
  fail(`unexpected headers: ${JSON.stringify(headers)}`);
}

const dataRows = rows
  .slice(2)
  .filter((row) => row && row.some((cell) => cell !== null && cell !== ""));
if (dataRows.length !== EXPECTED_COUNT) {
  fail(`expected ${EXPECTED_COUNT} songs, found ${dataRows.length}`);
}

const entries = [];
const seenRanks = new Set();
const seenSongs = new Set();
const warnings = [];

for (const [index, row] of dataRows.entries()) {
  const rank = row[0];
  const title = clean(row[1]);
  const artist = clean(row[2]);
  const year = row[3];
  const line = index + 3;

  if (!Number.isInteger(rank) || rank < 1 || rank > EXPECTED_COUNT) {
    fail(`row ${line}: invalid rank ${JSON.stringify(rank)}`);
  }
  if (seenRanks.has(rank)) fail(`row ${line}: duplicate rank ${rank}`);
  seenRanks.add(rank);

  if (!title) fail(`row ${line}: missing title`);
  if (!artist) fail(`row ${line}: missing artist`);
  if (!Number.isInteger(year) || year < 1900 || year > edition) {
    fail(`row ${line}: invalid year ${JSON.stringify(year)} for "${title}"`);
  }

  const songKey = duplicateKey(title, artist);
  if (seenSongs.has(songKey)) {
    fail(`row ${line}: duplicate title + artist "${title}" by ${artist}`);
  }
  seenSongs.add(songKey);

  const rawTitle = String(row[1] ?? "");
  const rawArtist = String(row[2] ?? "");
  if (rawTitle !== title || rawArtist !== artist) {
    warnings.push(`row ${line}: cleaned extra whitespace`);
  }

  entries.push({ rank, title, artist, year });
}

entries.sort((a, b) => a.rank - b.rank);
for (let i = 0; i < entries.length; i += 1) {
  if (entries[i].rank !== i + 1) fail(`rank gap: expected ${i + 1}, found ${entries[i].rank}`);
}

const dataset = {
  edition,
  source: {
    title: "NPO Radio 2 Top 2000",
    file: SOURCE_FILE,
    sheet: sheetName,
    sha256,
    importedAt: new Date().toISOString(),
  },
  count: entries.length,
  entries,
};

await mkdir(OUT_DIR, { recursive: true });
await writeFile(OUT_PATH, `${JSON.stringify(dataset, null, 2)}\n`, "utf8");

console.log(`✓ Imported ${entries.length} songs from the ${edition} edition`);
console.log(`  Sheet:   ${sheetName}`);
console.log(`  SHA-256: ${sha256}`);
if (warnings.length) {
  console.log(`  Cleaned ${warnings.length} cell(s) with extra whitespace`);
}
console.log(`  Output:  ${path.relative(ROOT, OUT_PATH)}`);
