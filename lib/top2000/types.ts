import type { VersionFlag } from "./normalize";

export interface Top2000Entry {
  rank: number;
  title: string;
  artist: string;
  year: number;
}

export interface Top2000Dataset {
  edition: number;
  source: {
    title: string;
    file: string;
    sheet: string;
    sha256: string;
    importedAt: string;
  };
  count: number;
  entries: Top2000Entry[];
}

export type ProviderId = "spotify" | "deezer" | "apple" | "demo";

export type SourceRef =
  | { kind: "liked" }
  | { kind: "playlist"; id: string; name: string };

export interface LibraryTrack {
  id: string;
  title: string;
  artist: string;
  album?: string | null;
  year?: number | null;
}

export interface SourcedTrack extends LibraryTrack {
  sources: SourceRef[];
}

export type MatchKind = "match" | "possible" | "version";
export type MatchConfidence = "exact" | "fuzzy" | "review";

export interface MatchedTrack {
  track: SourcedTrack;
  entry: Top2000Entry;
  kind: MatchKind;
  confidence: MatchConfidence;
  titleScore: number;
  artistScore: number;
  reason: string;
  versionNote?: string;
  /** Performance flags on the list entry and on the matched user track. */
  listFlags: VersionFlag[];
  trackFlags: VersionFlag[];
}

export interface SourceStat {
  key: string;
  label: string;
  kind: "liked" | "playlist";
  playlistId?: string;
  totalTracks: number;
  matchedTracks: number;
  matchedEntries: number;
}

export interface AnalysisResult {
  edition: number;
  totalTracks: number;
  matches: MatchedTrack[];
  possible: MatchedTrack[];
  versionMismatches: MatchedTrack[];
  notInList: SourcedTrack[];
  sourceStats: SourceStat[];
  summary: {
    matchedEntries: number;
    matchedTracks: number;
    possibleCount: number;
    versionCount: number;
    notInListCount: number;
    topMatch: MatchedTrack | null;
  };
}
