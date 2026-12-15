"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleAlert,
  Heart,
  Info,
  ListMusic,
  RefreshCw,
  Search,
  Sparkles,
  Trophy,
  Unplug,
  X,
} from "lucide-react";
import type {
  AnalysisResult,
  MatchedTrack,
  MatchConfidence,
  SourceRef,
  SourceStat,
  Top2000Entry,
} from "@/lib/top2000/types";
import { Logo } from "./Logo";
import { RibbonBackdrop } from "./RibbonBackdrop";
import { SiteFooter } from "./SiteFooter";
import {
  PROVIDER_META,
  ProviderBadge,
  SourceChips,
  likedLabel,
} from "./ProviderBits";
import type { ClientSession } from "./SetupScreen";

type ResultsTab = "matches" | "possible" | "versions" | "notInList";

interface EntryGroup {
  entry: Top2000Entry;
  matches: MatchedTrack[];
  sources: SourceRef[];
  bestConfidence: MatchConfidence;
}

function refKey(source: SourceRef): string {
  return source.kind === "liked" ? "liked" : `playlist:${source.id}`;
}

function mergeSources(matches: MatchedTrack[]): SourceRef[] {
  const seen = new Set<string>();
  const merged: SourceRef[] = [];
  for (const match of matches) {
    for (const source of match.track.sources) {
      const key = refKey(source);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(source);
    }
  }
  return merged;
}

function sourceMatches(sources: SourceRef[], filterKey: string): boolean {
  if (filterKey === "all") return true;
  return sources.some((source) => refKey(source) === filterKey);
}

function includesQuery(query: string, values: Array<string | null | undefined>): boolean {
  if (!query) return true;
  return values.some((value) => value?.toLowerCase().includes(query));
}

function sourceName(source: SourceRef, provider: ClientSession["provider"]): string {
  return source.kind === "liked" ? likedLabel(provider) : source.name;
}

function titleAndArtistDiffer(trackTitle: string, trackArtist: string, entry: Top2000Entry): boolean {
  return (
    trackTitle.trim().toLowerCase() !== entry.title.trim().toLowerCase() ||
    trackArtist.trim().toLowerCase() !== entry.artist.trim().toLowerCase()
  );
}

function CountUpNumber({ value, suffix }: { value: number; suffix?: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || value === 0) {
      setShown(value);
      return;
    }
    let frame = 0;
    const started = performance.now();
    const duration = 700;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setShown(Math.round(value * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return (
    <>
      {shown.toLocaleString("en-US")}
      {suffix}
    </>
  );
}

function EmptyPanel({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="empty-panel">
      <span className="empty-panel__icon">{icon}</span>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}

export function ResultsScreen({
  session,
  analysis,
  onNewScan,
  onDisconnect,
}: {
  session: ClientSession;
  analysis: AnalysisResult;
  onNewScan: () => void;
  onDisconnect: () => void;
}) {
  const provider = session.provider;
  const meta = PROVIDER_META[provider];
  const [tab, setTab] = useState<ResultsTab>("matches");
  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [visibleNotInList, setVisibleNotInList] = useState(60);
  const [showAllSourceCards, setShowAllSourceCards] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const resultsTopRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Move keyboard and screen-reader focus to the result summary when the
    // scan completes; the old scanning view no longer exists at this point.
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  const summary = analysis.summary;

  const groups = useMemo<EntryGroup[]>(() => {
    const map = new Map<number, { entry: Top2000Entry; matches: MatchedTrack[] }>();
    for (const match of analysis.matches) {
      const existing = map.get(match.entry.rank);
      if (existing) existing.matches.push(match);
      else map.set(match.entry.rank, { entry: match.entry, matches: [match] });
    }
    return [...map.values()]
      .map(({ entry, matches }) => ({
        entry,
        matches,
        sources: mergeSources(matches),
        bestConfidence: matches.some((match) => match.confidence === "fuzzy")
          ? ("fuzzy" as const)
          : ("exact" as const),
      }))
      .sort((a, b) => a.entry.rank - b.entry.rank);
  }, [analysis.matches]);

  const rankedStats = useMemo<SourceStat[]>(() => {
    return [...analysis.sourceStats].sort(
      (a, b) =>
        b.matchedEntries - a.matchedEntries ||
        b.matchedTracks - a.matchedTracks ||
        b.totalTracks - a.totalTracks ||
        (a.kind === "liked" ? -1 : 1),
    );
  }, [analysis.sourceStats]);

  const hitStats = rankedStats.filter((stat) => stat.matchedEntries > 0);
  const defaultSourceCards = (
    summary.matchedEntries > 0 ? hitStats.slice(0, 6) : rankedStats.slice(0, 4)
  );
  const sourceCards = showAllSourceCards ? rankedStats : defaultSourceCards;
  const hasHiddenSourceCards = rankedStats.length > defaultSourceCards.length;

  const normalisedQuery = query.trim().toLowerCase();

  const filteredGroups = useMemo(() => {
    return groups.filter((group) => {
      if (!sourceMatches(group.sources, sourceFilter)) return false;
      return includesQuery(normalisedQuery, [
        group.entry.title,
        group.entry.artist,
        String(group.entry.year),
        ...group.matches.flatMap((match) => [
          match.track.title,
          match.track.artist,
          match.reason,
        ]),
        ...group.sources.map((source) => sourceName(source, provider)),
      ]);
    });
  }, [groups, normalisedQuery, provider, sourceFilter]);

  const filteredPossible = useMemo(() => {
    return analysis.possible.filter((item) => {
      if (!sourceMatches(item.track.sources, sourceFilter)) return false;
      return includesQuery(normalisedQuery, [
        item.entry.title,
        item.entry.artist,
        item.track.title,
        item.track.artist,
        item.reason,
        ...item.track.sources.map((source) => sourceName(source, provider)),
      ]);
    });
  }, [analysis.possible, normalisedQuery, provider, sourceFilter]);

  const filteredVersions = useMemo(() => {
    return analysis.versionMismatches.filter((item) => {
      if (!sourceMatches(item.track.sources, sourceFilter)) return false;
      return includesQuery(normalisedQuery, [
        item.entry.title,
        item.entry.artist,
        item.track.title,
        item.track.artist,
        item.versionNote,
        ...item.track.sources.map((source) => sourceName(source, provider)),
      ]);
    });
  }, [analysis.versionMismatches, normalisedQuery, provider, sourceFilter]);

  const filteredNotInList = useMemo(() => {
    return analysis.notInList.filter((track) => {
      if (!sourceMatches(track.sources, sourceFilter)) return false;
      return includesQuery(normalisedQuery, [
        track.title,
        track.artist,
        track.album,
        ...track.sources.map((source) => sourceName(source, provider)),
      ]);
    });
  }, [analysis.notInList, normalisedQuery, provider, sourceFilter]);

  useEffect(() => {
    setVisibleNotInList(60);
  }, [tab, normalisedQuery, sourceFilter]);

  const tabs: Array<{ id: ResultsTab; label: string; count: number }> = [
    { id: "matches", label: "In the list", count: summary.matchedEntries },
    { id: "possible", label: "Possible matches", count: summary.possibleCount },
    { id: "versions", label: "Different version", count: summary.versionCount },
    { id: "notInList", label: "Not in the list", count: summary.notInListCount },
  ];
  const activeTab = tabs.find((item) => item.id === tab) ?? tabs[0];
  const filtersActive = normalisedQuery.length > 0 || sourceFilter !== "all";

  const clearFilters = () => {
    setQuery("");
    setSourceFilter("all");
  };

  const chooseSourceCard = (key: string) => {
    setSourceFilter((previous) => (previous === key ? "all" : key));
    setTab("matches");
    requestAnimationFrame(() => {
      resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const topMatch = summary.topMatch;
  const listShare = ((summary.matchedEntries / 2000) * 100).toFixed(2).replace(/\.?0+$/, "");
  const hitRate =
    analysis.totalTracks > 0
      ? Math.round((summary.matchedTracks / analysis.totalTracks) * 100)
      : 0;
  const providerLikedLabel = likedLabel(provider);

  return (
    <div className="results-page">
      <header className="app-header app-header--results">
        <div className="container app-header__inner">
          <Logo light />
          <div className="app-header__right app-header__right--results">
            <ProviderBadge provider={provider} label={session.accountName} compact />
            <button type="button" className="btn btn--quiet btn--sm" onClick={onNewScan}>
              <RefreshCw size={15} aria-hidden="true" />
              <span className="hide-on-small">Change sources</span>
              <span className="show-on-small">Rescan</span>
            </button>
            <button type="button" className="btn btn--quiet btn--sm" onClick={onDisconnect}>
              <Unplug size={15} aria-hidden="true" />
              Disconnect
            </button>
          </div>
        </div>
      </header>

      <main ref={resultsRef}>
        {/* Hero summary */}
        <section className="results-band" aria-labelledby="results-heading">
          <RibbonBackdrop variant="results" />
          <div className="container results-hero-wrap">
          <div className={`results-hero${summary.matchedEntries === 0 ? " results-hero--zero" : ""}`}>
            <div className="results-hero__main">
              <p className="eyebrow eyebrow--light">
                Your result · {meta.name} · Editie {analysis.edition}
              </p>
              <div className="results-hero__score">
                <span className="results-hero__number" aria-hidden="true">
                  <CountUpNumber value={summary.matchedEntries} />
                </span>
                <h1
                  id="results-heading"
                  className="results-hero__headline"
                  tabIndex={-1}
                  ref={headingRef}
                >
                  {summary.matchedEntries > 0 ? (
                    <span className="sr-only">{summary.matchedEntries} </span>
                  ) : null}
                  {summary.matchedEntries === 0 ? (
                    <>
                      {analysis.totalTracks === 0 ? (
                        <>
                          No songs to compare <em>just yet.</em>
                        </>
                      ) : (
                        <>
                          Not on the list <em>this year.</em>
                        </>
                      )}
                    </>
                  ) : summary.matchedEntries === 1 ? (
                    <>
                      of your songs made <em>the list.</em>
                    </>
                  ) : (
                    <>
                      of your songs made <em>the list.</em>
                    </>
                  )}
                </h1>
              </div>
              <p className="results-hero__sub">
                {summary.matchedEntries > 0 ? (
                  <>
                    {summary.matchedEntries === 1 ? "One entry" : `${summary.matchedEntries} entries`}{" "}
                    matched by {summary.matchedTracks}{" "}
                    {summary.matchedTracks === 1 ? "song" : "songs"} in your library. That&apos;s{" "}
                    <strong>
                      {listShare}% of the entire {analysis.edition} Top 2000
                    </strong>{" "}
                    — from {analysis.totalTracks.toLocaleString("en-US")} songs checked.
                  </>
                ) : (
                  <>
                    We checked {analysis.totalTracks.toLocaleString("en-US")}{" "}
                    {analysis.totalTracks === 1 ? "song" : "songs"} from your library and none of
                    them landed in the Top 2000.{" "}
                    {summary.versionCount + summary.possibleCount > 0
                      ? "There are a few near misses to inspect below."
                      : "The list is unforgiving this year."}
                  </>
                )}
              </p>

              <div className="results-hero__stats">
                <div>
                  <span className="results-hero__stat-label">Songs checked</span>
                  <strong>{analysis.totalTracks.toLocaleString("en-US")}</strong>
                </div>
                <div>
                  <span className="results-hero__stat-label">Hit rate</span>
                  <strong>{hitRate}%</strong>
                </div>
                <div>
                  <span className="results-hero__stat-label">Sources scanned</span>
                  <strong>{analysis.sourceStats.length}</strong>
                </div>
                <div>
                  <span className="results-hero__stat-label">Share of the list</span>
                  <strong>{listShare}%</strong>
                </div>
              </div>
            </div>

            <div className="results-hero__side">
              {topMatch ? (
                <div className="top-match">
                  <p className="eyebrow eyebrow--light">
                    <Trophy size={14} aria-hidden="true" /> Your highest entry
                  </p>
                  <div className="top-match__rank">
                    <span>#</span>
                    {topMatch.entry.rank}
                  </div>
                  <div className="top-match__body">
                    <h2>{topMatch.entry.title}</h2>
                    <p>
                      {topMatch.entry.artist} · {topMatch.entry.year}
                    </p>
                    <SourceChips sources={topMatch.track.sources} provider={provider} max={3} />
                    {topMatch.confidence === "fuzzy" ? (
                      <span className="match-type match-type--fuzzy" title={topMatch.reason}>
                        Close match
                      </span>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div className="top-match top-match--empty">
                  <p className="eyebrow eyebrow--light">
                    <Sparkles size={14} aria-hidden="true" /> Your highest entry
                  </p>
                  <div className="top-match__rank top-match__rank--empty">—</div>
                  <p className="top-match__empty-copy">
                    No rank to show yet. A different version or a possible match might still be
                    worth a look.
                  </p>
                </div>
              )}
            </div>
          </div>
          </div>
        </section>

        {/* Source breakdown */}
        {rankedStats.length > 0 ? (
          <section className="container results-section" aria-labelledby="breakdown-heading">
            <div className="results-section__head">
              <div>
                <p className="eyebrow">Where your hits live</p>
                <h2 id="breakdown-heading">
                  {providerLikedLabel} <em>&amp;</em> playlist breakdown
                </h2>
              </div>
              {hasHiddenSourceCards ? (
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => setShowAllSourceCards((value) => !value)}
                >
                  {showAllSourceCards
                    ? "Show fewer sources"
                    : `Show all ${rankedStats.length} sources`}
                </button>
              ) : null}
            </div>

            <div className="source-stats-grid">
              {sourceCards.map((stat) => {
                const ratio =
                  stat.totalTracks > 0
                    ? Math.min(100, Math.round((stat.matchedEntries / stat.totalTracks) * 100))
                    : 0;
                const active = sourceFilter === stat.key;
                return (
                  <button
                    type="button"
                    key={stat.key}
                    className={`source-stat${active ? " is-active" : ""}${
                      stat.matchedEntries === 0 ? " source-stat--zero" : ""
                    }`}
                    onClick={() => chooseSourceCard(stat.key)}
                    aria-pressed={active}
                    title={
                      active
                        ? "Click again to show all sources"
                        : `Show hits from ${stat.label}`
                    }
                  >
                    <span className="source-stat__top">
                      <span
                        className={`source-stat__icon${
                          stat.kind === "liked" ? " source-stat__icon--liked" : ""
                        }`}
                      >
                        {stat.kind === "liked" ? (
                          <Heart size={16} aria-hidden="true" />
                        ) : (
                          <ListMusic size={16} aria-hidden="true" />
                        )}
                      </span>
                      <span className="source-stat__label">{stat.label}</span>
                      {active ? <Check size={15} aria-hidden="true" /> : null}
                    </span>
                    <span className="source-stat__numbers">
                      <strong>{stat.matchedEntries.toLocaleString("en-US")}</strong>
                      <span>
                        {stat.matchedEntries === 1 ? "hit" : "hits"} from{" "}
                        {stat.totalTracks.toLocaleString("en-US")}{" "}
                        {stat.totalTracks === 1 ? "song" : "songs"}
                      </span>
                    </span>
                    <span className="source-stat__bar" aria-hidden="true">
                      <i style={{ width: `${ratio}%` }} />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Tabs and results list */}
        <section className="container results-section results-section--list" ref={resultsTopRef}>
          <div className="results-tabs" role="tablist" aria-label="Result categories">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`tab-${item.id}`}
                aria-selected={tab === item.id}
                aria-controls="results-panel"
                tabIndex={tab === item.id ? 0 : -1}
                className={`results-tab${tab === item.id ? " is-active" : ""}`}
                onClick={() => setTab(item.id)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                  event.preventDefault();
                  const index = tabs.findIndex((candidate) => candidate.id === tab);
                  const delta = event.key === "ArrowRight" ? 1 : -1;
                  const nextTab = tabs[(index + delta + tabs.length) % tabs.length];
                  setTab(nextTab.id);
                  document.getElementById(`tab-${nextTab.id}`)?.focus();
                }}
              >
                <span>{item.label}</span>
                <span className="results-tab__count">{item.count.toLocaleString("en-US")}</span>
              </button>
            ))}
          </div>

          <div className="results-toolbar">
            <label className="search-field">
              <Search size={17} aria-hidden="true" />
              <span className="sr-only">Search results</span>
              <input
                id="results-search"
                name="q"
                type="search"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={
                  tab === "notInList"
                    ? "Search your library…"
                    : "Search by song, artist or playlist…"
                }
              />
              {query ? (
                <button
                  type="button"
                  className="search-field__clear"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              ) : null}
            </label>

            <label className="select-field">
              <span className="sr-only">Filter by source</span>
              <select
                id="results-source"
                name="source"
                value={sourceFilter}
                onChange={(event) => setSourceFilter(event.target.value)}
              >
                <option value="all">All sources</option>
                {analysis.sourceStats.map((stat) => (
                  <option key={stat.key} value={stat.key}>
                    {stat.label} ({stat.matchedEntries}{" "}
                    {stat.matchedEntries === 1 ? "hit" : "hits"})
                  </option>
                ))}
              </select>
              <ChevronDown size={16} aria-hidden="true" />
            </label>
          </div>

          {filtersActive ? (
            <div className="active-filters">
              <span>
                Showing “{activeTab.label}”{" "}
                {sourceFilter === "all"
                  ? "across all sources"
                  : `from “${analysis.sourceStats.find((stat) => stat.key === sourceFilter)?.label ?? "one source"}”`}
                {normalisedQuery ? ` matching “${query.trim()}”` : ""}
              </span>
              <button type="button" className="text-btn" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          ) : null}

          <div
            id="results-panel"
            role="tabpanel"
            aria-labelledby={`tab-${tab}`}
            className="results-panel"
          >
            {tab === "matches" ? (
              <>
                <div className="tab-intro">
                  <span className="tab-intro__icon tab-intro__icon--hit">
                    <Check size={17} aria-hidden="true" />
                  </span>
                  <p>
                    <strong>These count.</strong> Each song below is in the {analysis.edition}{" "}
                    Top 2000. If one song appears in several sources, it is shown once with all of
                    its sources.
                  </p>
                </div>

                {filteredGroups.length === 0 ? (
                  <EmptyPanel
                    icon={filtersActive ? <Search size={23} aria-hidden="true" /> : <ListMusic size={23} aria-hidden="true" />}
                    title={filtersActive ? "No hits match these filters" : "No songs in the list yet"}
                  >
                    {filtersActive ? (
                      <>
                        Try a different search or{" "}
                        <button type="button" className="inline-link" onClick={clearFilters}>
                          clear the filters
                        </button>{" "}
                        to see all {summary.matchedEntries} hits.
                      </>
                    ) : (
                      <>
                        None of the songs you selected made the {analysis.edition} list. Check the
                        other tabs for near misses and different versions.
                      </>
                    )}
                  </EmptyPanel>
                ) : (
                  <ol className="hit-list">
                    {filteredGroups.map((group) => {
                      const firstMatch = group.matches[0];
                      const uniqueTracks = new Map<string, MatchedTrack>();
                      for (const match of group.matches) uniqueTracks.set(match.track.id, match);
                      const tracks = [...uniqueTracks.values()];
                      const displayTrack = tracks[0].track;
                      const showTrackLine =
                        tracks.length > 1 ||
                        titleAndArtistDiffer(
                          displayTrack.title,
                          displayTrack.artist,
                          group.entry,
                        );
                      return (
                        <li className="hit-row" key={group.entry.rank}>
                          <div
                            className={`hit-row__rank${
                              group.entry.rank <= 10 ? " hit-row__rank--top" : ""
                            }`}
                            aria-label={`Rank ${group.entry.rank}`}
                          >
                            <span>#</span>
                            {group.entry.rank.toLocaleString("en-US")}
                          </div>
                          <div className="hit-row__body">
                            <div className="hit-row__title-line">
                              <h3>{group.entry.title}</h3>
                              <span
                                className={`match-type ${
                                  group.bestConfidence === "fuzzy"
                                    ? "match-type--fuzzy"
                                    : "match-type--hit"
                                }`}
                                title={firstMatch.reason}
                              >
                                {group.bestConfidence === "fuzzy" ? (
                                  "Close match"
                                ) : (
                                  <>
                                    <Check size={12} aria-hidden="true" /> Exact
                                  </>
                                )}
                              </span>
                            </div>
                            <p className="hit-row__artist">
                              {group.entry.artist} <span>· {group.entry.year}</span>
                            </p>
                            {showTrackLine ? (
                              <div className="hit-row__library">
                                <p>
                                  <span>In your library</span>{" "}
                                  {tracks.map((match, index) => (
                                    <span key={match.track.id}>
                                      {index > 0 ? " · " : ""}
                                      {match.track.title}
                                      <em> — {match.track.artist}</em>
                                    </span>
                                  ))}
                                </p>
                                {firstMatch.confidence === "fuzzy" ? (
                                  <small>{firstMatch.reason}</small>
                                ) : null}
                              </div>
                            ) : null}
                            <SourceChips sources={group.sources} provider={provider} className="hit-row__chips" />
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </>
            ) : null}

            {tab === "possible" ? (
              <>
                <div className="tab-intro tab-intro--review">
                  <span className="tab-intro__icon tab-intro__icon--review">
                    <CircleAlert size={17} aria-hidden="true" />
                  </span>
                  <p>
                    <strong>Not counted — worth a look.</strong> These titles are close to a list
                    entry and the artist is compatible, but the match isn&apos;t certain enough to
                    put in your score. Play the songs side by side if you want to be sure.
                  </p>
                </div>
                {filteredPossible.length === 0 ? (
                  <EmptyPanel
                    icon={<Sparkles size={23} aria-hidden="true" />}
                    title={filtersActive ? "No possible matches under these filters" : "No uncertain matches"}
                  >
                    {filtersActive
                      ? "Clear or change the filters to see everything in this category."
                      : "Every counted hit was a confident match, and nothing else landed in the grey area. That's a clean result."}
                  </EmptyPanel>
                ) : (
                  <ol className="hit-list">
                    {filteredPossible.map((item, index) => (
                      <li className="hit-row hit-row--review" key={`${item.entry.rank}-${item.track.id}-${index}`}>
                        <div className="hit-row__rank" aria-label={`Rank ${item.entry.rank}`}>
                          <span>#</span>
                          {item.entry.rank.toLocaleString("en-US")}
                        </div>
                        <div className="hit-row__body">
                          <div className="hit-row__title-line">
                            <h3>{item.entry.title}</h3>
                            <span className="match-type match-type--review">Needs a look</span>
                          </div>
                          <p className="hit-row__artist">
                            {item.entry.artist} <span>· {item.entry.year}</span>
                          </p>
                          <div className="hit-row__library hit-row__library--review">
                            <p>
                              <span>Your track</span> {item.track.title}
                              <em> — {item.track.artist}</em>
                            </p>
                            <small>{item.reason}</small>
                          </div>
                          <SourceChips sources={item.track.sources} provider={provider} />
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </>
            ) : null}

            {tab === "versions" ? (
              <>
                <div className="tab-intro tab-intro--version">
                  <span className="tab-intro__icon tab-intro__icon--version">
                    <Info size={17} aria-hidden="true" />
                  </span>
                  <p>
                    <strong>Same song, different recording.</strong> The list names a specific
                    version — think live, acoustic or remix — and your library has another one.
                    These are left out of your count on purpose.
                  </p>
                </div>
                {filteredVersions.length === 0 ? (
                  <EmptyPanel
                    icon={<Info size={23} aria-hidden="true" />}
                    title={filtersActive ? "No version notes under these filters" : "No version differences"}
                  >
                    {filtersActive
                      ? "Clear or change the filters to see everything in this category."
                      : "Nothing in your selected sources matched a list song only by a different version."}
                  </EmptyPanel>
                ) : (
                  <ol className="hit-list">
                    {filteredVersions.map((item, index) => (
                      <li className="hit-row hit-row--version" key={`${item.entry.rank}-${item.track.id}-${index}`}>
                        <div className="hit-row__rank" aria-label={`Rank ${item.entry.rank}`}>
                          <span>#</span>
                          {item.entry.rank.toLocaleString("en-US")}
                        </div>
                        <div className="hit-row__body">
                          <div className="hit-row__title-line">
                            <h3>{item.entry.title}</h3>
                            <span className="match-type match-type--version">Version note</span>
                          </div>
                          <p className="hit-row__artist">
                            {item.entry.artist} <span>· {item.entry.year}</span>
                          </p>
                          <div className="hit-row__library hit-row__library--version">
                            <p>
                              <span>Your track</span> {item.track.title}
                              <em> — {item.track.artist}</em>
                            </p>
                            {item.versionNote ? <small>{item.versionNote}</small> : null}
                          </div>
                          <SourceChips sources={item.track.sources} provider={provider} />
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </>
            ) : null}

            {tab === "notInList" ? (
              <>
                <div className="tab-intro tab-intro--plain">
                  <span className="tab-intro__icon">
                    <ListMusic size={17} aria-hidden="true" />
                  </span>
                  <p>
                    <strong>Not in the {analysis.edition} Top 2000.</strong> These{" "}
                    {filteredNotInList.length.toLocaleString("en-US")}{" "}
                    {filteredNotInList.length === 1 ? "song doesn't" : "songs don't"} appear on the
                    list. Handy for double-checking a favourite that didn&apos;t make it.
                  </p>
                </div>
                {filteredNotInList.length === 0 ? (
                  <EmptyPanel
                    icon={filtersActive ? <Search size={23} aria-hidden="true" /> : <Sparkles size={23} aria-hidden="true" />}
                    title={filtersActive ? "No songs match these filters" : "Nothing left over"}
                  >
                    {filtersActive
                      ? "Try a different search or clear the filters."
                      : "You scanned no unmatched songs — or you didn't scan anything. Either way, there's nothing to show here."}
                  </EmptyPanel>
                ) : (
                  <>
                    <ul className="miss-list">
                      {filteredNotInList.slice(0, visibleNotInList).map((track, index) => (
                        <li className="miss-row" key={`${track.id}-${index}`}>
                          <span className="miss-row__index">{String(index + 1).padStart(2, "0")}</span>
                          <div className="miss-row__copy">
                            <strong>{track.title}</strong>
                            <span>
                              {track.artist}
                              {track.album ? ` · ${track.album}` : ""}
                            </span>
                          </div>
                          <SourceChips sources={track.sources} provider={provider} max={2} />
                        </li>
                      ))}
                    </ul>
                    {filteredNotInList.length > visibleNotInList ? (
                      <div className="load-more">
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => setVisibleNotInList((count) => count + 60)}
                        >
                          Show 60 more
                          <span>
                            {Math.min(60, filteredNotInList.length - visibleNotInList)} remaining
                          </span>
                        </button>
                      </div>
                    ) : null}
                  </>
                )}
              </>
            ) : null}
          </div>

          <div className="results-actions">
            <div>
              <p className="eyebrow">Changed your mind?</p>
              <h3>Scan a different mix of sources.</h3>
            </div>
            <div className="results-actions__buttons">
              <button type="button" className="btn btn--ink" onClick={onNewScan}>
                <RefreshCw size={16} aria-hidden="true" /> Change sources
              </button>
              <button type="button" className="btn btn--ghost" onClick={onDisconnect}>
                Disconnect <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        <section className="container method-note" aria-label="How the score is counted">
          <div className="method-note__icon">
            <Info size={20} aria-hidden="true" />
          </div>
          <div>
            <h2>How this score is counted</h2>
            <p>
              Your headline number counts <strong>unique Top 2000 entries</strong>. A song that
              appears in {providerLikedLabel} and three playlists counts once, with every source
              shown. Possible matches and different versions never enter the main count. Every song
              was compared locally in your browser against the {analysis.edition} list; your
              streaming library was not saved.
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
