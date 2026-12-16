import {
  compareArtists,
  diceCoefficient,
  formatVersionFlags,
  normalizeArtist,
  normalizeTitle,
  sameVersionFlags,
  titleBigrams,
  type NormalizedArtist,
  type NormalizedTitle,
  type VersionFlag,
} from "./normalize";
import type {
  AnalysisResult,
  LibraryTrack,
  MatchedTrack,
  MatchConfidence,
  MatchKind,
  SourceRef,
  SourceStat,
  SourcedTrack,
  Top2000Dataset,
  Top2000Entry,
} from "./types";

interface IndexedEntry extends Top2000Entry {
  norm: NormalizedTitle;
  entryArtist: NormalizedArtist;
  bigrams: Set<string>;
}

interface Candidate {
  entry: IndexedEntry;
  titleScore: number;
  exactTitle: boolean;
  artistScore: number;
  artistLevel: "full" | "primary" | "partial" | "none";
}

interface Evaluation {
  entry: Top2000Entry;
  kind: MatchKind;
  confidence: MatchConfidence;
  titleScore: number;
  artistScore: number;
  reason: string;
  versionNote?: string;
  listFlags: VersionFlag[];
  trackFlags: VersionFlag[];
  flagsEqual: boolean;
  yearDistance: number;
}

const KIND_PRIORITY: Record<MatchKind, number> = { match: 3, version: 2, possible: 1 };
const CONFIDENCE_PRIORITY: Record<MatchConfidence, number> = { exact: 3, fuzzy: 2, review: 1 };

const FUZZY_MATCH_THRESHOLD = 0.88;
const POSSIBLE_MATCH_THRESHOLD = 0.8;
const STRONG_ARTIST_THRESHOLD = 0.75;
const PARTIAL_ARTIST_THRESHOLD = 0.5;

function versionSentence(
  listFlags: VersionFlag[],
  trackFlags: VersionFlag[],
): string {
  return `The list has the ${formatVersionFlags(listFlags)}; your track is the ${formatVersionFlags(trackFlags)}.`;
}

function classifyCandidate(
  norm: NormalizedTitle,
  candidate: Candidate,
  track: LibraryTrack,
): Evaluation | null {
  const { entry, titleScore, exactTitle, artistScore, artistLevel } = candidate;
  const flagsEqual = sameVersionFlags(norm.flags, entry.norm.flags);
  const strongArtist = artistScore >= STRONG_ARTIST_THRESHOLD;

  let kind: MatchKind;
  let confidence: MatchConfidence;
  let reason: string;
  let versionNote: string | undefined;

  if (exactTitle && strongArtist) {
    if (flagsEqual) {
      kind = "match";
      confidence = "exact";
      reason =
        norm.flags.length > 0
          ? `Same title, artist and ${formatVersionFlags(norm.flags)}.`
          : "Exact title and artist match.";
    } else {
      kind = "version";
      confidence = "exact";
      reason = "Same song, but a different version is listed.";
      versionNote = versionSentence(entry.norm.flags, norm.flags);
    }
  } else if (titleScore >= FUZZY_MATCH_THRESHOLD && strongArtist) {
    if (flagsEqual) {
      kind = "match";
      confidence = "fuzzy";
      reason = "Near-identical title with a compatible artist credit.";
    } else {
      kind = "version";
      confidence = "fuzzy";
      reason = "Very similar title, but a different version is listed.";
      versionNote = versionSentence(entry.norm.flags, norm.flags);
    }
  } else if (titleScore >= POSSIBLE_MATCH_THRESHOLD && strongArtist) {
    kind = "possible";
    confidence = "review";
    reason = "Similar title and compatible artist — worth a quick check.";
    if (!flagsEqual) versionNote = versionSentence(entry.norm.flags, norm.flags);
  } else if (exactTitle && artistLevel === "partial") {
    kind = "possible";
    confidence = "review";
    reason = "Exact title, but the artist credit only partly overlaps.";
    if (!flagsEqual) versionNote = versionSentence(entry.norm.flags, norm.flags);
  } else {
    return null;
  }

  const yearDistance =
    typeof track.year === "number" && Number.isFinite(track.year)
      ? Math.abs(entry.year - track.year)
      : 1000;

  // Only present the year in the explanation when it is actually reassuring.
  if (confidence === "fuzzy" && yearDistance <= 1) {
    reason += " Release year agrees.";
  }

  return {
    entry: {
      rank: entry.rank,
      title: entry.title,
      artist: entry.artist,
      year: entry.year,
    },
    kind,
    confidence,
    titleScore,
    artistScore,
    reason,
    versionNote,
    listFlags: entry.norm.flags,
    trackFlags: norm.flags,
    flagsEqual,
    yearDistance,
  };
}

function compareEvaluations(a: Evaluation, b: Evaluation): number {
  return (
    KIND_PRIORITY[b.kind] - KIND_PRIORITY[a.kind] ||
    CONFIDENCE_PRIORITY[b.confidence] - CONFIDENCE_PRIORITY[a.confidence] ||
    b.titleScore - a.titleScore ||
    b.artistScore - a.artistScore ||
    Number(b.flagsEqual) - Number(a.flagsEqual) ||
    a.yearDistance - b.yearDistance ||
    a.entry.rank - b.entry.rank
  );
}

export class Top2000Matcher {
  private readonly entries: IndexedEntry[];
  private readonly exactByKey = new Map<string, number[]>();
  private readonly bigramIndex = new Map<string, number[]>();

  constructor(entries: Top2000Entry[]) {
    this.entries = entries.map((entry) => {
      const norm = normalizeTitle(entry.title);
      return {
        ...entry,
        norm,
        entryArtist: normalizeArtist(entry.artist),
        bigrams: titleBigrams(norm.compact),
      };
    });

    this.entries.forEach((entry, index) => {
      const exact = this.exactByKey.get(entry.norm.key);
      if (exact) exact.push(index);
      else this.exactByKey.set(entry.norm.key, [index]);

      for (const gram of entry.bigrams) {
        const posting = this.bigramIndex.get(gram);
        if (posting) posting.push(index);
        else this.bigramIndex.set(gram, [index]);
      }
    });
  }

  private findCandidates(track: LibraryTrack, norm: NormalizedTitle): Candidate[] {
    const candidateIndexes = new Set<number>();
    for (const index of this.exactByKey.get(norm.key) ?? []) candidateIndexes.add(index);

    const queryGrams = titleBigrams(norm.compact);
    if (queryGrams.size > 0) {
      const sharedCounts = new Map<number, number>();
      for (const gram of queryGrams) {
        const posting = this.bigramIndex.get(gram);
        if (!posting) continue;
        for (const index of posting) {
          sharedCounts.set(index, (sharedCounts.get(index) ?? 0) + 1);
        }
      }
      const minimumShared =
        norm.compact.length <= 4 ? 1 : Math.max(2, Math.floor(queryGrams.size * 0.3));
      for (const [index, count] of sharedCounts) {
        if (count >= minimumShared) candidateIndexes.add(index);
      }
    }

    const candidates: Candidate[] = [];
    for (const index of candidateIndexes) {
      const entry = this.entries[index];
      const exactTitle = norm.key === entry.norm.key;
      const titleScore = exactTitle
        ? 1
        : diceCoefficient(queryGrams, entry.bigrams);
      if (titleScore < POSSIBLE_MATCH_THRESHOLD) continue;

      const artist = compareArtists(entry.artist, track.artist);
      if (artist.score < PARTIAL_ARTIST_THRESHOLD) continue;

      candidates.push({
        entry,
        titleScore,
        exactTitle,
        artistScore: artist.score,
        artistLevel: artist.level,
      });
    }
    return candidates;
  }

  matchTrack(track: LibraryTrack): Omit<MatchedTrack, "track"> | null {
    if (!track.title?.trim() || !track.artist?.trim()) return null;
    const norm = normalizeTitle(track.title);
    if (!norm.key) return null;

    const candidates = this.findCandidates(track, norm);
    if (candidates.length === 0) return null;

    let best: Evaluation | null = null;
    for (const candidate of candidates) {
      const evaluation = classifyCandidate(norm, candidate, track);
      if (!evaluation) continue;
      if (!best || compareEvaluations(evaluation, best) < 0) best = evaluation;
    }
    if (!best) return null;

    return {
      entry: best.entry,
      kind: best.kind,
      confidence: best.confidence,
      titleScore: Number(best.titleScore.toFixed(3)),
      artistScore: Number(best.artistScore.toFixed(3)),
      reason: best.reason,
      ...(best.versionNote ? { versionNote: best.versionNote } : {}),
      listFlags: best.listFlags,
      trackFlags: best.trackFlags,
    };
  }
}

function sourceKey(source: SourceRef): string {
  return source.kind === "liked" ? "liked" : `playlist:${source.id}`;
}

function dedupeSources(sources: SourceRef[]): SourceRef[] {
  const seen = new Set<string>();
  const result: SourceRef[] = [];
  for (const source of sources) {
    const key = sourceKey(source);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(source);
  }
  return result;
}

export function analyzeLibrary(
  tracks: SourcedTrack[],
  dataset: Top2000Dataset,
  matcher = new Top2000Matcher(dataset.entries),
): AnalysisResult {
  const matches: MatchedTrack[] = [];
  const possible: MatchedTrack[] = [];
  const versionMismatches: MatchedTrack[] = [];
  const notInList: SourcedTrack[] = [];

  for (const rawTrack of tracks) {
    const track: SourcedTrack = { ...rawTrack, sources: dedupeSources(rawTrack.sources) };
    const result = matcher.matchTrack(track);
    if (!result) {
      notInList.push(track);
      continue;
    }
    const matched: MatchedTrack = { track, ...result };
    if (matched.kind === "match") matches.push(matched);
    else if (matched.kind === "version") versionMismatches.push(matched);
    else possible.push(matched);
  }

  const byRankThenTitle = (a: MatchedTrack, b: MatchedTrack) =>
    a.entry.rank - b.entry.rank ||
    a.track.title.localeCompare(b.track.title) ||
    a.track.artist.localeCompare(b.track.artist);

  matches.sort(byRankThenTitle);
  possible.sort(byRankThenTitle);
  versionMismatches.sort(byRankThenTitle);
  notInList.sort(
    (a, b) => a.title.localeCompare(b.title) || a.artist.localeCompare(b.artist),
  );

  // Per-source statistics. A track in several sources counts for each source,
  // while headline numbers are deduplicated by entry and by track.
  const stats = new Map<
    string,
    {
      key: string;
      label: string;
      kind: "liked" | "playlist";
      playlistId?: string;
      totalTracks: number;
      matchedTracks: number;
      entries: Set<number>;
    }
  >();
  const ensureStat = (source: SourceRef) => {
    const key = sourceKey(source);
    let stat = stats.get(key);
    if (!stat) {
      stat = {
        key,
        label: source.kind === "liked" ? "Liked Songs" : source.name,
        kind: source.kind,
        ...(source.kind === "playlist" ? { playlistId: source.id } : {}),
        totalTracks: 0,
        matchedTracks: 0,
        entries: new Set<number>(),
      };
      stats.set(key, stat);
    }
    return stat;
  };

  const allTracks: SourcedTrack[] = [
    ...matches.map((match) => match.track),
    ...possible.map((match) => match.track),
    ...versionMismatches.map((match) => match.track),
    ...notInList,
  ];
  for (const track of allTracks) {
    for (const source of track.sources) ensureStat(source).totalTracks += 1;
  }
  for (const match of matches) {
    for (const source of match.track.sources) {
      const stat = ensureStat(source);
      stat.matchedTracks += 1;
      stat.entries.add(match.entry.rank);
    }
  }

  const sourceStats: SourceStat[] = [...stats.values()]
    .map((stat) => ({
      key: stat.key,
      label: stat.label,
      kind: stat.kind,
      ...(stat.playlistId ? { playlistId: stat.playlistId } : {}),
      totalTracks: stat.totalTracks,
      matchedTracks: stat.matchedTracks,
      matchedEntries: stat.entries.size,
    }))
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "liked" ? -1 : 1;
      return a.label.localeCompare(b.label);
    });

  const matchedRanks = new Set(matches.map((match) => match.entry.rank));

  return {
    edition: dataset.edition,
    totalTracks: tracks.length,
    matches,
    possible,
    versionMismatches,
    notInList,
    sourceStats,
    summary: {
      matchedEntries: matchedRanks.size,
      matchedTracks: matches.length,
      possibleCount: possible.length,
      versionCount: versionMismatches.length,
      notInListCount: notInList.length,
      topMatch: matches[0] ?? null,
    },
  };
}
