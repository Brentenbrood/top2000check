import { afterEach, describe, expect, it, vi } from "vitest";
import datasetJson from "@/data/top2000/2026.json";
import {
  createScanCheckpoint,
  progressFromCheckpoint,
  ScanInterruptedError,
  scanLibrary,
  type ScanCheckpoint,
  type ScanNotice,
  type ScanProgressState,
  type ScanSelection,
} from "@/lib/client/scan";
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

function demoSelections(): ScanSelection[] {
  const overview = getDemoOverview();
  return [
    { key: "liked", kind: "liked", label: "Liked Songs", expectedTotal: overview.likedCount },
    ...overview.playlists.map((playlist) => ({
      key: `playlist:${playlist.id}`,
      kind: "playlist" as const,
      playlistId: playlist.id,
      label: playlist.name,
      expectedTotal: playlist.trackCount,
    })),
  ];
}

function demoResponse(url: URL, offset: number): Response | null {
  if (url.pathname === "/api/library/demo/liked") {
    return Response.json(getDemoLikedPage(offset));
  }
  const playlistMatch = url.pathname.match(/^\/api\/library\/demo\/playlists\/([^/]+)$/);
  if (playlistMatch) {
    return Response.json(getDemoPlaylistPage(decodeURIComponent(playlistMatch[1]), offset));
  }
  return null;
}

function demoFetch(
  onRequest?: (url: URL, offset: number) => Response | null | undefined,
): ReturnType<typeof vi.fn> {
  const mock = vi.fn(async (input: Parameters<typeof fetch>[0]) => {
    const url = new URL(String(input), "http://localhost");
    const offset = Number(url.searchParams.get("offset") ?? 0);
    const override = onRequest?.(url, offset);
    if (override) return override;
    const response = demoResponse(url, offset);
    if (response) return response;
    return Response.json({ error: { code: "not_found", message: "Not found" } }, { status: 404 });
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

describe("demo library + client scanner", () => {
  it("scans every demo source, deduplicates tracks and produces the expected result", async () => {
    const seenUrls: string[] = [];
    demoFetch((url) => {
      seenUrls.push(url.pathname + url.search);
      return undefined;
    });

    const snapshots: ScanProgressState[] = [];
    const notices: Array<ScanNotice | null> = [];
    const controller = new AbortController();
    const checkpoint = createScanCheckpoint("demo", demoSelections());
    const { tracks, checkpoint: finished } = await scanLibrary({
      provider: "demo",
      signal: controller.signal,
      checkpoint,
      callbacks: {
        onProgress: (progress) => snapshots.push(progress),
        onNotice: (notice) => notices.push(notice),
      },
    });

    expect(tracks).toHaveLength(49);
    expect(finished.tracks).toHaveLength(49);
    expect(finished.sources.every((source) => source.status === "done")).toBe(true);
    expect(seenUrls).toHaveLength(4);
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

  it("retries a transient upstream failure automatically", async () => {
    let roadtripAttempts = 0;
    demoFetch((url) => {
      if (url.pathname === "/api/library/demo/playlists/demo-roadtrip") {
        roadtripAttempts += 1;
        if (roadtripAttempts === 1) {
          return Response.json(
            { error: { code: "upstream_error", message: "Temporary provider outage" } },
            { status: 502 },
          );
        }
      }
      return undefined;
    });

    const notices: Array<ScanNotice | null> = [];
    const checkpoint = createScanCheckpoint("demo", demoSelections());
    const { tracks } = await scanLibrary({
      provider: "demo",
      signal: new AbortController().signal,
      checkpoint,
      retryBaseDelayMs: 0,
      callbacks: {
        onProgress: () => undefined,
        onNotice: (notice) => notices.push(notice),
      },
    });

    expect(roadtripAttempts).toBe(2);
    expect(tracks).toHaveLength(49);
    expect(notices.some((notice) => notice?.kind === "retrying")).toBe(true);
    expect(notices[notices.length - 1]).toBeNull();
  });

  it("resumes from the failed source instead of rescanning completed sources", async () => {
    const firstCheckpoint = createScanCheckpoint("demo", demoSelections());
    demoFetch((url) => {
      if (url.pathname === "/api/library/demo/playlists/demo-dutch") {
        return Response.json(
          { error: { code: "upstream_error", message: "Deezer-style temporary failure" } },
          { status: 502 },
        );
      }
      return undefined;
    });

    let caught: unknown;
    try {
      await scanLibrary({
        provider: "demo",
        signal: new AbortController().signal,
        checkpoint: firstCheckpoint,
        maxTransientRetries: 0,
        callbacks: { onProgress: () => undefined, onNotice: () => undefined },
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ScanInterruptedError);
    const interrupted = caught as ScanInterruptedError;
    expect(interrupted.code).toBe("upstream_error");
    expect(interrupted.sourceLabel).toBe("Dutch classics");
    expect(interrupted.checkpoint).toBe(firstCheckpoint);

    const statuses = firstCheckpoint.sources.map((source) => [source.label, source.status]);
    expect(statuses).toEqual([
      ["Liked Songs", "done"],
      ["Roadtrip", "done"],
      ["Dutch classics", "scanning"],
      ["Guilty pleasures", "pending"],
    ]);
    expect(firstCheckpoint.totalProcessed).toBe(38);
    expect(firstCheckpoint.tracks.length).toBeGreaterThan(0);

    // The progress snapshot built from the checkpoint shows completed sources.
    const resumedProgress = progressFromCheckpoint(firstCheckpoint);
    expect(resumedProgress.sources.filter((source) => source.status === "done")).toHaveLength(2);
    expect(resumedProgress.currentKey).toBe("playlist:demo-dutch");

    // Second attempt: every request now succeeds. Completed sources must not be
    // requested again; the scan continues with Dutch classics and Guilty pleasures.
    const resumedUrls: string[] = [];
    demoFetch((url) => {
      resumedUrls.push(url.pathname + url.search);
      return undefined;
    });

    const { tracks, checkpoint: finished } = await scanLibrary({
      provider: "demo",
      signal: new AbortController().signal,
      checkpoint: firstCheckpoint,
      callbacks: { onProgress: () => undefined, onNotice: () => undefined },
    });

    expect(resumedUrls).toEqual([
      "/api/library/demo/playlists/demo-dutch?offset=0",
      "/api/library/demo/playlists/demo-guilty?offset=0",
    ]);
    expect(finished.sources.every((source) => source.status === "done")).toBe(true);
    expect(finished.totalProcessed).toBe(65);
    expect(tracks).toHaveLength(49);
    expect(analyzeLibrary(tracks, dataset).summary.matchedEntries).toBe(42);
  });

  it("resumes a multi-page source from the next page offset", async () => {
    const selections: ScanSelection[] = [
      { key: "liked", kind: "liked", label: "Liked Songs", expectedTotal: 22 },
    ];
    const checkpoint: ScanCheckpoint = createScanCheckpoint("demo", selections);
    // Force page one to advertise a next page; page two fails once, then succeeds empty.
    let pageOne = true;
    let pageTwoAttempts = 0;
    const urls: string[] = [];
    demoFetch((url, offset) => {
      urls.push(`${url.pathname}?offset=${offset}`);
      if (offset === 0 && pageOne) {
        pageOne = false;
        const page = getDemoLikedPage(0);
        return Response.json({ ...page, nextOffset: 25 });
      }
      if (offset === 25) {
        pageTwoAttempts += 1;
        if (pageTwoAttempts === 1) {
          return Response.json(
            { error: { code: "upstream_error", message: "Page two failed" } },
            { status: 502 },
          );
        }
        return Response.json({ tracks: [], nextOffset: null, processed: 0, total: 22 });
      }
      return Response.json({ tracks: [], nextOffset: null, processed: 0, total: 22 });
    });

    await expect(
      scanLibrary({
        provider: "demo",
        signal: new AbortController().signal,
        checkpoint,
        maxTransientRetries: 0,
        callbacks: { onProgress: () => undefined, onNotice: () => undefined },
      }),
    ).rejects.toBeInstanceOf(ScanInterruptedError);

    expect(checkpoint.sources[0].offset).toBe(25);
    expect(urls).toEqual(["/api/library/demo/liked?offset=0", "/api/library/demo/liked?offset=25"]);

    await scanLibrary({
      provider: "demo",
      signal: new AbortController().signal,
      checkpoint,
      retryBaseDelayMs: 0,
      callbacks: { onProgress: () => undefined, onNotice: () => undefined },
    });
    expect(urls[urls.length - 1]).toBe("/api/library/demo/liked?offset=25");
    expect(urls.filter((entry) => entry.endsWith("offset=0"))).toHaveLength(1);
    expect(checkpoint.sources[0].status).toBe("done");
  });

  it("stops cleanly when cancelled before scanning starts", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      scanLibrary({
        provider: "demo",
        signal: controller.signal,
        checkpoint: createScanCheckpoint("demo", [
          { key: "liked", kind: "liked", label: "Liked Songs", expectedTotal: 22 },
        ]),
        callbacks: { onProgress: () => undefined, onNotice: () => undefined },
      }),
    ).rejects.toMatchObject({ name: "AbortError" });
  });
});
