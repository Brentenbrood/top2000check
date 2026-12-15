import { afterEach, describe, expect, it, vi } from "vitest";
import datasetJson from "@/data/top2000/2026.json";
import { scanLibrary, type ScanProgressState, type ScanSelection } from "@/lib/client/scan";
import {
  getDemoLikedPage,
  getDemoOverview,
  getDemoPlaylistPage,
} from "@/lib/providers/demo";
import { analyzeLibrary } from "@/lib/top2000/match";
import type { Top2000Dataset } from "@/lib/top2000/types";

const dataset = datasetJson as Top2000Dataset;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("demo library + client scanner", () => {
  it("scans every demo source, deduplicates tracks and produces the expected result", async () => {
    const overview = getDemoOverview();
    const selections: ScanSelection[] = [
      { key: "liked", kind: "liked", label: "Liked Songs", expectedTotal: overview.likedCount },
      ...overview.playlists.map((playlist) => ({
        key: `playlist:${playlist.id}`,
        kind: "playlist" as const,
        playlistId: playlist.id,
        label: playlist.name,
        expectedTotal: playlist.trackCount,
      })),
    ];

    const seenUrls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: Parameters<typeof fetch>[0]) => {
        const url = new URL(String(input), "http://localhost");
        seenUrls.push(url.pathname + url.search);
        const offset = Number(url.searchParams.get("offset") ?? 0);
        if (url.pathname === "/api/library/demo/liked") {
          return Response.json(getDemoLikedPage(offset));
        }
        const playlistMatch = url.pathname.match(/^\/api\/library\/demo\/playlists\/([^/]+)$/);
        if (playlistMatch) {
          return Response.json(getDemoPlaylistPage(decodeURIComponent(playlistMatch[1]), offset));
        }
        return Response.json({ error: { code: "not_found", message: "Not found" } }, { status: 404 });
      }),
    );

    const snapshots: ScanProgressState[] = [];
    const notices: Array<string | null> = [];
    const controller = new AbortController();
    const tracks = await scanLibrary({
      provider: "demo",
      selections,
      signal: controller.signal,
      callbacks: {
        onProgress: (progress) => snapshots.push(progress),
        onNotice: (notice) => notices.push(notice),
      },
    });

    expect(tracks).toHaveLength(49);
    expect(snapshots.length).toBeGreaterThan(6);
    const last = snapshots[snapshots.length - 1];
    expect(last.totalProcessed).toBe(65);
    expect(last.uniqueTracks).toBe(49);
    expect(last.sources.every((source) => source.status === "done")).toBe(true);
    expect(last.notice).toBeNull();
    expect(notices.every((notice) => notice === null)).toBe(true);

    // A track present in Liked Songs and Guilty pleasures keeps both sources.
    const fixYou = tracks.find((track) => track.id === "demo-fix-you");
    expect(fixYou?.sources).toHaveLength(2);
    expect(fixYou?.sources).toEqual(
      expect.arrayContaining([
        { kind: "liked" },
        { kind: "playlist", id: "demo-guilty", name: "Guilty pleasures" },
      ]),
    );

    const result = analyzeLibrary(tracks, dataset);
    expect(result.totalTracks).toBe(49);
    expect(result.summary.matchedEntries).toBe(42);
    expect(result.summary.matchedTracks).toBe(42);
    expect(result.summary.versionCount).toBe(1);
    expect(result.summary.possibleCount).toBe(0);
    expect(result.summary.notInListCount).toBe(6);
    expect(result.summary.topMatch?.entry.rank).toBe(1);
    expect(result.versionMismatches[0]).toMatchObject({
      entry: { rank: 169, title: "Another 45 Miles (Naked)" },
      kind: "version",
    });
    expect(result.versionMismatches[0].versionNote).toContain("acoustic");

    const liked = result.sourceStats.find((stat) => stat.key === "liked");
    expect(liked).toMatchObject({ totalTracks: 22, matchedTracks: 17, matchedEntries: 17 });
    expect(result.sourceStats.find((stat) => stat.key === "playlist:demo-roadtrip")).toMatchObject({
      totalTracks: 16,
      matchedTracks: 14,
    });
    expect(result.sourceStats.find((stat) => stat.key === "playlist:demo-dutch")).toMatchObject({
      totalTracks: 12,
      matchedTracks: 11,
    });
    expect(result.sourceStats.find((stat) => stat.key === "playlist:demo-guilty")).toMatchObject({
      totalTracks: 15,
      matchedTracks: 15,
    });

    // Three of the six misses share a title with a listed song but not the artist.
    const misses = result.notInList.map((track) => `${track.title} — ${track.artist}`);
    expect(misses).toContain("Zombie — Bad Wolves");
    expect(misses).toContain("Hallelujah — Pentatonix");
    expect(misses).toContain("Levitating — Dua Lipa");
  });

  it("stops cleanly when cancelled before scanning starts", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      scanLibrary({
        provider: "demo",
        selections: [{ key: "liked", kind: "liked", label: "Liked Songs", expectedTotal: 22 }],
        signal: controller.signal,
        callbacks: { onProgress: () => undefined, onNotice: () => undefined },
      }),
    ).rejects.toMatchObject({ name: "AbortError" });
  });
});
