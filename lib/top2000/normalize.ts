export type VersionFlag =
  | "live"
  | "acoustic"
  | "remix"
  | "demo"
  | "instrumental"
  | "acapella"
  | "karaoke"
  | "cover"
  | "reprise";

const FLAG_RULES: Array<{ flag: VersionFlag; pattern: RegExp }> = [
  { flag: "live", pattern: /\blive\b/i },
  { flag: "acoustic", pattern: /\bacoustic\b|\bunplugged\b|\bnaked\b/i },
  { flag: "remix", pattern: /\bremix\b|\brmx\b/i },
  { flag: "demo", pattern: /\bdemo\b/i },
  { flag: "instrumental", pattern: /\binstrumental\b/i },
  { flag: "acapella", pattern: /\ba\s?capp?ella\b/i },
  { flag: "karaoke", pattern: /\bkaraoke\b|\bbacking track\b/i },
  { flag: "cover", pattern: /\bcover\b/i },
  { flag: "reprise", pattern: /\breprise\b/i },
];

// These annotations describe a release edition, not a different performance.
// They are safe to ignore when comparing a streaming track with a list entry.
const BENIGN_ANNOTATION =
  /\b(remaster(?:ed)?|albumversie|album version|single version|single edit|radio edit|radio version|radio mix|mono|stereo|deluxe|bonus track|explicit|clean|feat\.?|featuring|ft\.?|from|soundtrack|motion picture|original soundtrack|film|series|original mix|extended mix|extended version|album mix|edit)\b/i;

const CHAR_REPLACEMENTS: Record<string, string> = {
  ø: "o",
  æ: "ae",
  œ: "oe",
  ß: "ss",
  ł: "l",
  đ: "d",
  ð: "d",
  þ: "th",
  ı: "i",
};

const ARTIST_STOP_WORDS = new Set([
  "the",
  "and",
  "en",
  "et",
  "y",
  "feat",
  "featuring",
  "ft",
  "with",
  "vs",
  "versus",
  "x",
]);

export function stripDiacritics(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[øæœßłđðþı]/g, (char) => CHAR_REPLACEMENTS[char] ?? char);
}

function cleanSpaces(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function flagFor(text: string): VersionFlag | null {
  for (const rule of FLAG_RULES) {
    if (rule.pattern.test(text)) return rule.flag;
  }
  return null;
}

/**
 * Splits a display title into a base title and the significant version flags.
 *
 * "Bohemian Rhapsody (2011 Remaster)" -> base "Bohemian Rhapsody", no flags
 * "Another 45 Miles (Live)"          -> base "Another 45 Miles", live
 * "Slaap Lekker (Fantastig Toch)"    -> base "Slaap Lekker Fantastig Toch", no flags
 */
export function extractTitleBase(title: string): {
  base: string;
  flags: VersionFlag[];
} {
  let base = cleanSpaces(title);
  const flags = new Set<VersionFlag>();

  // Bracketed annotations: (…), […]
  base = base.replace(/[([{]([^()[\]{}]*)[)\]}]/g, (_match, rawContent: string) => {
    const content = rawContent.trim();
    if (!content) return " ";
    const flag = flagFor(content);
    if (flag) {
      flags.add(flag);
      return " ";
    }
    if (BENIGN_ANNOTATION.test(content)) return " ";
    // Unknown bracket content may be part of the real title, e.g. "(Fantastig Toch)".
    return ` ${content} `;
  });

  // Trailing streaming suffixes such as " - Remastered 2011" or " - Live at Wembley".
  for (let i = 0; i < 4; i += 1) {
    const match = base.match(/\s+[-–—]\s+([^-–—]+)$/);
    if (!match || match.index === undefined) break;
    const content = match[1].trim();
    const flag = flagFor(content);
    if (flag) {
      flags.add(flag);
      base = base.slice(0, match.index);
      continue;
    }
    if (BENIGN_ANNOTATION.test(content)) {
      base = base.slice(0, match.index);
      continue;
    }
    break;
  }

  return { base: cleanSpaces(base), flags: [...flags].sort() };
}

function textToTokens(value: string): string[] {
  const cleaned = stripDiacritics(value)
    .replace(/['’`´]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return cleaned ? cleaned.split(/\s+/) : [];
}

export interface NormalizedTitle {
  /** Normalized base title without significant version flags. */
  key: string;
  /** Key with all whitespace removed, used for bigram similarity. */
  compact: string;
  flags: VersionFlag[];
  base: string;
}

export function normalizeTitle(title: string): NormalizedTitle {
  const { base, flags } = extractTitleBase(title);
  const tokens = textToTokens(base);
  if (tokens[0] === "the") tokens.shift();
  const key = tokens.join(" ");
  return { key, compact: tokens.join(""), flags, base };
}

export interface NormalizedArtist {
  tokens: string[];
  tokenSet: Set<string>;
  primaryTokens: string[];
  primarySet: Set<string>;
}

function artistTokens(artist: string): string[] {
  return textToTokens(artist).filter((token) => !ARTIST_STOP_WORDS.has(token));
}

function primaryArtistRaw(artist: string): string {
  const primary = cleanSpaces(artist).split(
    /\s+(?:feat\.?|featuring|ft\.?|with|vs\.?|versus|x|&)\s+|[,;]/i,
  )[0];
  return primary?.trim() || artist;
}

export function normalizeArtist(artist: string): NormalizedArtist {
  const tokens = artistTokens(artist);
  const primaryTokens = artistTokens(primaryArtistRaw(artist));
  return {
    tokens,
    tokenSet: new Set(tokens),
    primaryTokens,
    primarySet: new Set(primaryTokens),
  };
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  for (const token of small) {
    if (large.has(token)) intersection += 1;
  }
  return intersection / (a.size + b.size - intersection);
}

export interface ArtistMatch {
  score: number;
  level: "full" | "primary" | "partial" | "none";
}

/**
 * Compares the artist credit on a list entry with a streaming track.
 * A cover by an unrelated artist must not count as the listed recording.
 */
export function compareArtists(entryArtist: string, trackArtist: string): ArtistMatch {
  const a = normalizeArtist(entryArtist);
  const b = normalizeArtist(trackArtist);
  if (a.tokenSet.size === 0 || b.tokenSet.size === 0) {
    return { score: 0, level: "none" };
  }

  const full = jaccard(a.tokenSet, b.tokenSet);
  if (full >= 0.75) return { score: Math.max(0.95, full), level: "full" };

  const primary = jaccard(a.primarySet, b.primarySet);
  if (primary >= 0.75) return { score: Math.max(0.9, primary * 0.95), level: "primary" };

  let shared = 0;
  for (const token of a.tokenSet) {
    if (b.tokenSet.has(token)) shared += 1;
  }
  if (full >= 0.5 && shared >= 2) {
    return { score: 0.6, level: "partial" };
  }

  return { score: 0, level: "none" };
}

export function sameVersionFlags(a: VersionFlag[], b: VersionFlag[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((flag, index) => flag === sortedB[index]);
}

export function titleBigrams(compact: string): Set<string> {
  const grams = new Set<string>();
  if (!compact) return grams;
  if (compact.length === 1) {
    grams.add(compact);
    return grams;
  }
  for (let i = 0; i < compact.length - 1; i += 1) {
    grams.add(compact.slice(i, i + 2));
  }
  return grams;
}

export function diceCoefficient(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  for (const gram of small) {
    if (large.has(gram)) intersection += 1;
  }
  return (2 * intersection) / (a.size + b.size);
}

export function formatVersionFlags(flags: VersionFlag[]): string {
  if (flags.length === 0) return "standard version";
  return flags.join(" + ");
}
