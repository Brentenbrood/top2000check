import { describe, expect, it } from "vitest";
import datasetJson from "@/data/top2000/2026.json";
import { Top2000Matcher, analyzeLibrary } from "@/lib/top2000/match";
import type { SourcedTrack, Top2000Dataset } from "@/lib/top2000/types";

const dataset = datasetJson as Top2000Dataset;
const matcher = new Top2000Matcher(dataset.entries);

function track(
  id: string,
  title: string,
  artist: string,
  sources: SourcedTrack["sources"] = [{ kind: "liked" }],
  year?: number,
): SourcedTrack {
  return { id, title, artist, sources, ...(year ? { year } : {}) };
}

describe("Top 2000 dataset", () => {
  it("contains a complete, ordered 2026 edition", () => {
    expect(dataset.edition).toBe(2026);
    expect(dataset.count).toBe(2000);
    expect(dataset.entries).toHaveLength(2000);
    expect(dataset.entries[0]).toEqual({
      rank: 1,
      title: "Bohemian Rhapsody",
      artist: "Queen",
      year: 1975,
    });
    expect(dataset.entries[1999].rank).toBe(2000);
    const keys = new Set(dataset.entries.map((entry) => `${entry.title}|${entry.artist}`));
    expect(keys.size).toBe(2000);
  });
});

describe("Top2000Matcher", () => {
  it("matches exact hits, including album-version entries and remasters", () => {
    expect(matcher.matchTrack(track("1", "Bohemian Rhapsody (2011 Remaster)", "Queen"))?.entry.rank).toBe(1);
    expect(matcher.matchTrack(track("2", "Africa", "Toto"))?.entry.rank).toBe(26);
    expect(matcher.matchTrack(track("3", "Heroes - 2017 Remaster", "David Bowie"))?.entry.rank).toBe(28);
    expect(matcher.matchTrack(track("4", "Stairway to Heaven", "Led Zeppelin"))?.entry.rank).toBe(8);
  });

  it("uses the artist to tell same-title songs apart", () => {
    expect(matcher.matchTrack(track("1", "Zombie", "The Cranberries"))?.entry.rank).toBe(51);
    expect(matcher.matchTrack(track("2", "Zombie", "YUNGBLUD"))?.entry.rank).toBe(1992);
    expect(matcher.matchTrack(track("3", "Zombie", "Bad Wolves"))).toBeNull();
    expect(matcher.matchTrack(track("4", "Hallelujah", "Jeff Buckley"))?.entry.rank).toBe(368);
    expect(matcher.matchTrack(track("5", "Hallelujah", "Leonard Cohen"))?.entry.rank).toBe(241);
    expect(matcher.matchTrack(track("6", "Hallelujah", "Pentatonix"))).toBeNull();
  });

  it("handles collaborations and artist aliases", () => {
    expect(matcher.matchTrack(track("1", "Under Pressure", "Queen"))?.entry.rank).toBe(132);
    expect(matcher.matchTrack(track("2", "Under Pressure", "Queen & David Bowie"))?.entry.rank).toBe(132);
    expect(matcher.matchTrack(track("3", "Door de Wind", "Miss Montreal"))?.entry.rank).toBe(131);
    expect(matcher.matchTrack(track("4", "Wake Me Up", "Avicii"))?.entry.rank).toBe(454);
    expect(matcher.matchTrack(track("5", "Slaap Lekker (Fantastig Toch)", "Diggy Dex & Eva De Roovere"))?.entry.rank).toBe(1944);
  });

  it("classifies live, acoustic and studio versions separately", () => {
    const studio = matcher.matchTrack(track("1", "Another 45 Miles", "Golden Earring"));
    expect(studio?.kind).toBe("version");
    expect(studio?.entry.rank).toBe(169);
    expect(studio?.versionNote).toContain("acoustic");

    const naked = matcher.matchTrack(track("2", "Another 45 Miles (Naked)", "Golden Earring"));
    expect(naked?.kind).toBe("match");
    expect(naked?.confidence).toBe("exact");

    const live = matcher.matchTrack(track("3", "Fix You - Live", "Coldplay"));
    expect(live?.kind).toBe("version");
    expect(live?.entry.rank).toBe(4);
  });

  it("allows small typos with a strict fuzzy fallback", () => {
    const fuzzy = matcher.matchTrack(track("1", "Bohemian Rapsody", "Queen"));
    expect(fuzzy?.kind).toBe("match");
    expect(fuzzy?.confidence).toBe("fuzzy");
    expect(fuzzy?.entry.rank).toBe(1);

    const wrongArtist = matcher.matchTrack(track("2", "Bohemian Rapsody", "Some Cover Band"));
    expect(wrongArtist).toBeNull();

    const review = matcher.matchTrack(track("3", "Stairway to Heavan", "Led Zeppelin"));
    expect(review?.kind).toBe("possible");
    expect(review?.entry.rank).toBe(8);

    const tooDifferent = matcher.matchTrack(track("4", "Completely Different Song", "Queen"));
    expect(tooDifferent).toBeNull();
  });

  it("does not confuse songs that merely share words", () => {
    expect(matcher.matchTrack(track("1", "Wake Me Up When September Ends", "Green Day"))?.entry.rank).toBe(538);
    expect(matcher.matchTrack(track("2", "Wake Me Up", "Avicii"))?.entry.rank).toBe(454);
    expect(matcher.matchTrack(track("3", "Wake Me Up Before You Go-Go", "Wham!"))?.entry.rank).toBe(1399);
  });
});

describe("analyzeLibrary", () => {
  it("deduplicates sources and reports per-source statistics", () => {
    const tracks: SourcedTrack[] = [
      track("1", "Bohemian Rhapsody", "Queen", [
        { kind: "liked" },
        { kind: "playlist", id: "roadtrip", name: "Roadtrip" },
      ]),
      track("2", "Fix You", "Coldplay", [
        { kind: "liked" },
        { kind: "playlist", id: "roadtrip", name: "Roadtrip" },
        { kind: "playlist", id: "roadtrip", name: "Roadtrip" },
      ]),
      track("3", "Zombie", "Bad Wolves", [{ kind: "liked" }]),
      track("4", "Another 45 Miles", "Golden Earring", [
        { kind: "playlist", id: "dutch", name: "Dutch classics" },
      ]),
      track("5", "Bohemian Rapsody", "Queen", [{ kind: "playlist", id: "dutch", name: "Dutch classics" }]),
    ];

    const result = analyzeLibrary(tracks, dataset);
    expect(result.summary.matchedEntries).toBe(2);
    expect(result.summary.matchedTracks).toBe(3);
    expect(result.summary.topMatch?.entry.rank).toBe(1);
    expect(result.summary.versionCount).toBe(1);
    expect(result.summary.notInListCount).toBe(1);
    expect(result.matches.map((match) => match.entry.rank)).toEqual([1, 1, 4]);
    expect(result.matches.find((match) => match.track.id === "1")?.track.sources).toHaveLength(2);

    const liked = result.sourceStats.find((stat) => stat.key === "liked");
    expect(liked).toMatchObject({ totalTracks: 3, matchedTracks: 2, matchedEntries: 2 });
    const roadtrip = result.sourceStats.find((stat) => stat.key === "playlist:roadtrip");
    expect(roadtrip).toMatchObject({ totalTracks: 2, matchedTracks: 2, matchedEntries: 2 });
    const dutch = result.sourceStats.find((stat) => stat.key === "playlist:dutch");
    expect(dutch).toMatchObject({ totalTracks: 2, matchedTracks: 1, matchedEntries: 1 });
  });

  it("keeps possible matches out of the headline count", () => {
    const result = analyzeLibrary(
      [track("1", "Stairway to Heavan", "Led Zeppelin")],
      dataset,
    );
    expect(result.possible).toHaveLength(1);
    expect(result.possible[0].entry.rank).toBe(8);
    expect(result.matches).toHaveLength(0);
    expect(result.summary.matchedEntries).toBe(0);
    expect(result.summary.possibleCount).toBe(1);
  });
});
