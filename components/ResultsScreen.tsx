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
import { useI18n, type Messages } from "@/lib/i18n";
import type { VersionFlag } from "@/lib/top2000/normalize";
import type {
  AnalysisResult,
  MatchedTrack,
  SourceRef,
  SourceStat,
  Top2000Entry,
} from "@/lib/top2000/types";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { RibbonBackdrop } from "./RibbonBackdrop";
import { SiteFooter } from "./SiteFooter";
import {
  PROVIDER_META,
  ProviderBadge,
  SourceChips,
} from "./ProviderBits";
import type { ClientSession } from "./SetupScreen";

type ResultsTab = "matches" | "possible" | "versions" | "notInList";

interface EntryGroup {
  entry: Top2000Entry;
  matches: MatchedTrack[];
  sources: SourceRef[];
  bestConfidence: "exact" | "fuzzy";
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

function sourceName(source: SourceRef, likedName: string): string {
  return source.kind === "liked" ? likedName : source.name;
}

function titleAndArtistDiffer(trackTitle: string, trackArtist: string, entry: Top2000Entry): boolean {
  return (
    trackTitle.trim().toLowerCase() !== entry.title.trim().toLowerCase() ||
    trackArtist.trim().toLowerCase() !== entry.artist.trim().toLowerCase()
  );
}

function sameFlags(a: VersionFlag[], b: VersionFlag[]): boolean {
  return a.length === b.length && a.every((flag, index) => flag === b[index]);
}

function versionLabel(flags: VersionFlag[], t: Messages): string {
  if (flags.length === 0) return t.versionFlags.standard;
  return flags.map((flag) => t.versionFlags[flag]).join(" + ");
}

function versionNoteText(match: MatchedTrack, t: Messages): string {
  return t.versionSentence(versionLabel(match.listFlags, t), versionLabel(match.trackFlags, t));
}

function reasonText(match: MatchedTrack, t: Messages): string {
  if (!sameFlags(match.listFlags, match.trackFlags)) return versionNoteText(match, t);
  if (match.artistScore < 0.75) return t.matchReasons.possibleArtist;
  if (match.confidence === "fuzzy") return t.matchReasons.fuzzy;
  if (match.confidence === "exact") {
    return match.trackFlags.length > 0
      ? t.matchReasons.exactVersioned(versionLabel(match.trackFlags, t))
      : t.matchReasons.exact;
  }
  return t.matchReasons.possibleTitle;
}

function CountUpNumber({ value, suffix }: { value: number; suffix?: string }) {
  const { formatNumber } = useI18n();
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
      {formatNumber(shown)}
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
  const { t, formatNumber } = useI18n();
  const provider = session.provider;
  const providerName = provider === "demo" ? t.providers.demo : PROVIDER_META[provider].name;
  const providerLikedLabel = t.sources.liked(provider);
  const [tab, setTab] = useState<ResultsTab>("matches");
  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [visibleNotInList, setVisibleNotInList] = useState(60);
  const [showAllSourceCards, setShowAllSourceCards] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const resultsTopRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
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

  const statLabel = (stat: SourceStat) => (stat.kind === "liked" ? providerLikedLabel : stat.label);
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
          reasonText(match, t),
        ]),
        ...group.sources.map((source) => sourceName(source, providerLikedLabel)),
      ]);
    });
  }, [groups, normalisedQuery, providerLikedLabel, sourceFilter, t]);

  const filteredPossible = useMemo(() => {
    return analysis.possible.filter((item) => {
      if (!sourceMatches(item.track.sources, sourceFilter)) return false;
      return includesQuery(normalisedQuery, [
        item.entry.title,
        item.entry.artist,
        item.track.title,
        item.track.artist,
        reasonText(item, t),
        ...item.track.sources.map((source) => sourceName(source, providerLikedLabel)),
      ]);
    });
  }, [analysis.possible, normalisedQuery, providerLikedLabel, sourceFilter, t]);

  const filteredVersions = useMemo(() => {
    return analysis.versionMismatches.filter((item) => {
      if (!sourceMatches(item.track.sources, sourceFilter)) return false;
      return includesQuery(normalisedQuery, [
        item.entry.title,
        item.entry.artist,
        item.track.title,
        item.track.artist,
        versionNoteText(item, t),
        ...item.track.sources.map((source) => sourceName(source, providerLikedLabel)),
      ]);
    });
  }, [analysis.versionMismatches, normalisedQuery, providerLikedLabel, sourceFilter, t]);

  const filteredNotInList = useMemo(() => {
    return analysis.notInList.filter((track) => {
      if (!sourceMatches(track.sources, sourceFilter)) return false;
      return includesQuery(normalisedQuery, [
        track.title,
        track.artist,
        track.album,
        ...track.sources.map((source) => sourceName(source, providerLikedLabel)),
      ]);
    });
  }, [analysis.notInList, normalisedQuery, providerLikedLabel, sourceFilter]);

  useEffect(() => {
    setVisibleNotInList(60);
  }, [tab, normalisedQuery, sourceFilter]);

  const tabs: Array<{ id: ResultsTab; label: string; count: number }> = [
    { id: "matches", label: t.results.tabs.inList, count: summary.matchedEntries },
    { id: "possible", label: t.results.tabs.possible, count: summary.possibleCount },
    { id: "versions", label: t.results.tabs.versions, count: summary.versionCount },
    { id: "notInList", label: t.results.tabs.notInList, count: summary.notInListCount },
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
  const listShare = formatNumber(Number(((summary.matchedEntries / 2000) * 100).toFixed(2)));
  const hitRate = formatNumber(
    analysis.totalTracks > 0
      ? Math.round((summary.matchedTracks / analysis.totalTracks) * 100)
      : 0,
  );
  const selectedSourceStat = rankedStats.find((stat) => stat.key === sourceFilter);
  const activeSourceLabel = selectedSourceStat ? statLabel(selectedSourceStat) : null;

  return (
    <div className="results-page">
      <header className="app-header app-header--results">
        <div className="container app-header__inner">
          <Logo light />
          <div className="app-header__right app-header__right--results">
            <LanguageSwitcher />
            <ProviderBadge
              provider={provider}
              label={
                provider === "demo"
                  ? t.providers.demo
                  : provider === "apple"
                    ? t.setup.appleAccount
                    : session.accountName
              }
              compact
            />
            <button type="button" className="btn btn--quiet btn--sm" onClick={onNewScan}>
              <RefreshCw size={15} aria-hidden="true" />
              <span className="hide-on-small">{t.results.header.changeSources}</span>
              <span className="show-on-small">{t.results.header.rescanShort}</span>
            </button>
            <button type="button" className="btn btn--quiet btn--sm" onClick={onDisconnect}>
              <Unplug size={15} aria-hidden="true" />
              <span className="hide-on-small">{t.results.header.disconnect}</span>
              <span className="show-on-small">{t.results.header.disconnectShort}</span>
            </button>
          </div>
        </div>
      </header>

      <main ref={resultsRef}>
        <section className="results-band" aria-labelledby="results-heading">
          <RibbonBackdrop variant="results" />
          <div className="container results-hero-wrap">
            <div className={`results-hero${summary.matchedEntries === 0 ? " results-hero--zero" : ""}`}>
              <div className="results-hero__main">
                <p className="eyebrow eyebrow--light">
                  {t.results.hero.eyebrow(providerName, analysis.edition)}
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
                      <span className="sr-only">{formatNumber(summary.matchedEntries)} </span>
                    ) : null}
                    {summary.matchedEntries === 0 ? (
                      analysis.totalTracks === 0 ? (
                        <>
                          {t.results.hero.zeroNoTracksA} <em>{t.results.hero.zeroNoTracksEm}</em>
                        </>
                      ) : (
                        <>
                          {t.results.hero.zeroTitleA} <em>{t.results.hero.zeroTitleEm}</em>
                        </>
                      )
                    ) : (
                      <>
                        {t.results.hero.titleA} <em>{t.results.hero.titleEm}</em>
                      </>
                    )}
                  </h1>
                </div>
                <p className="results-hero__sub">
                  {summary.matchedEntries > 0 ? (
                    <>
                      {t.results.hero.summaryMatchedLead(
                        summary.matchedEntries,
                        summary.matchedTracks,
                      )}{" "}
                      {t.results.hero.summaryMatchedJoin}{" "}
                      <strong>
                        {t.results.hero.summaryMatchedStrong(listShare, analysis.edition)}
                      </strong>{" "}
                      {t.results.hero.summaryMatchedTail(formatNumber(analysis.totalTracks))}
                    </>
                  ) : (
                    <>
                      {t.results.hero.summaryZeroLead(formatNumber(analysis.totalTracks))}{" "}
                      {summary.versionCount + summary.possibleCount > 0
                        ? t.results.hero.summaryZeroNearMiss
                        : t.results.hero.summaryZeroNoNearMiss}
                    </>
                  )}
                </p>

                <div className="results-hero__stats">
                  <div>
                    <span className="results-hero__stat-label">{t.results.hero.statChecked}</span>
                    <strong>{formatNumber(analysis.totalTracks)}</strong>
                  </div>
                  <div>
                    <span className="results-hero__stat-label">{t.results.hero.statHitRate}</span>
                    <strong>{hitRate}%</strong>
                  </div>
                  <div>
                    <span className="results-hero__stat-label">{t.results.hero.statSources}</span>
                    <strong>{formatNumber(analysis.sourceStats.length)}</strong>
                  </div>
                  <div>
                    <span className="results-hero__stat-label">{t.results.hero.statShare}</span>
                    <strong>{listShare}%</strong>
                  </div>
                </div>
              </div>

              <div className="results-hero__side">
                {topMatch ? (
                  <div className="top-match">
                    <p className="eyebrow eyebrow--light">
                      <Trophy size={14} aria-hidden="true" /> {t.results.hero.highestEntry}
                    </p>
                    <div className="top-match__rank">
                      <span>#</span>
                      {formatNumber(topMatch.entry.rank)}
                    </div>
                    <div className="top-match__body">
                      <h2>{topMatch.entry.title}</h2>
                      <p>
                        {topMatch.entry.artist} · {topMatch.entry.year}
                      </p>
                      <SourceChips sources={topMatch.track.sources} provider={provider} max={3} />
                      {topMatch.confidence === "fuzzy" ? (
                        <span
                          className="match-type match-type--fuzzy"
                          title={reasonText(topMatch, t)}
                        >
                          {t.matchTypes.close}
                        </span>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <div className="top-match top-match--empty">
                    <p className="eyebrow eyebrow--light">
                      <Sparkles size={14} aria-hidden="true" /> {t.results.hero.highestEntry}
                    </p>
                    <div className="top-match__rank top-match__rank--empty">—</div>
                    <p className="top-match__empty-copy">{t.results.hero.noRank}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {rankedStats.length > 0 ? (
          <section className="container results-section" aria-labelledby="breakdown-heading">
            <div className="results-section__head">
              <div>
                <p className="eyebrow">{t.results.breakdown.eyebrow}</p>
                <h2 id="breakdown-heading">
                  {providerLikedLabel} <em>&amp;</em> {t.results.breakdown.breakdownWord}
                </h2>
              </div>
              {hasHiddenSourceCards ? (
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => setShowAllSourceCards((value) => !value)}
                >
                  {showAllSourceCards
                    ? t.results.breakdown.showFewer
                    : t.results.breakdown.showAll(rankedStats.length)}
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
                const label = statLabel(stat);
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
                        ? t.results.breakdown.cardTitleClear
                        : t.results.breakdown.cardTitleShow(label)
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
                      <span className="source-stat__label">{label}</span>
                      {active ? <Check size={15} aria-hidden="true" /> : null}
                    </span>
                    <span className="source-stat__numbers">
                      <strong>{formatNumber(stat.matchedEntries)}</strong>
                      <span>
                        {t.results.breakdown.hitsFrom(stat.matchedEntries, stat.totalTracks)}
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

        <section className="container results-section results-section--list" ref={resultsTopRef}>
          <div className="results-tabs" role="tablist" aria-label={t.results.tabs.aria}>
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
                <span className="results-tab__count">{formatNumber(item.count)}</span>
              </button>
            ))}
          </div>

          <div className="results-toolbar">
            <label className="search-field">
              <Search size={17} aria-hidden="true" />
              <span className="sr-only">{t.results.searchAria}</span>
              <input
                id="results-search"
                name="q"
                type="search"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={
                  tab === "notInList"
                    ? t.results.searchPlaceholderLibrary
                    : t.results.searchPlaceholderList
                }
              />
              {query ? (
                <button
                  type="button"
                  className="search-field__clear"
                  onClick={() => setQuery("")}
                  aria-label={t.results.clearSearchAria}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              ) : null}
            </label>

            <label className="select-field">
              <span className="sr-only">{t.results.filterAria}</span>
              <select
                id="results-source"
                name="source"
                value={sourceFilter}
                onChange={(event) => setSourceFilter(event.target.value)}
              >
                <option value="all">{t.results.allSources}</option>
                {analysis.sourceStats.map((stat) => {
                  const label = statLabel(stat);
                  return (
                    <option key={stat.key} value={stat.key}>
                      {t.results.sourceOption(label, stat.matchedEntries)}
                    </option>
                  );
                })}
              </select>
              <ChevronDown size={16} aria-hidden="true" />
            </label>
          </div>

          {filtersActive ? (
            <div className="active-filters">
              <span>
                {t.results.activeFilters(
                  activeTab.label,
                  sourceFilter === "all" ? null : activeSourceLabel,
                  normalisedQuery ? query.trim() : null,
                )}
              </span>
              <button type="button" className="text-btn" onClick={clearFilters}>
                {t.results.clearFilters}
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
                    <strong>{t.results.intros.matchesTitle}</strong>{" "}
                    {t.results.intros.matchesBody(analysis.edition)}
                  </p>
                </div>

                {filteredGroups.length === 0 ? (
                  <EmptyPanel
                    icon={
                      filtersActive ? (
                        <Search size={23} aria-hidden="true" />
                      ) : (
                        <ListMusic size={23} aria-hidden="true" />
                      )
                    }
                    title={
                      filtersActive ? t.results.empty.filteredHitsTitle : t.results.empty.noHitsTitle
                    }
                  >
                    {filtersActive ? (
                      <>
                        {t.results.empty.filteredHitsBefore}{" "}
                        <button type="button" className="inline-link" onClick={clearFilters}>
                          {t.results.empty.filteredHitsLink}
                        </button>{" "}
                        {t.results.empty.filteredHitsAfter(summary.matchedEntries)}
                      </>
                    ) : (
                      t.results.empty.noHitsText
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
                      const reason = reasonText(firstMatch, t);
                      return (
                        <li className="hit-row" key={group.entry.rank}>
                          <div
                            className={`hit-row__rank${
                              group.entry.rank <= 10 ? " hit-row__rank--top" : ""
                            }`}
                            aria-label={t.results.rows.rankAria(group.entry.rank)}
                          >
                            <span>#</span>
                            {formatNumber(group.entry.rank)}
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
                                title={reason}
                              >
                                {group.bestConfidence === "fuzzy" ? (
                                  t.matchTypes.close
                                ) : (
                                  <>
                                    <Check size={12} aria-hidden="true" /> {t.matchTypes.exact}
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
                                  <span>{t.results.rows.inYourLibrary}</span>{" "}
                                  {tracks.map((match, index) => (
                                    <span key={match.track.id}>
                                      {index > 0 ? " · " : ""}
                                      {match.track.title}
                                      <em> — {match.track.artist}</em>
                                    </span>
                                  ))}
                                </p>
                                {firstMatch.confidence === "fuzzy" ? (
                                  <small>{reason}</small>
                                ) : null}
                              </div>
                            ) : null}
                            <SourceChips
                              sources={group.sources}
                              provider={provider}
                              className="hit-row__chips"
                            />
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
                    <strong>{t.results.intros.possibleTitle}</strong>{" "}
                    {t.results.intros.possibleBody}
                  </p>
                </div>
                {filteredPossible.length === 0 ? (
                  <EmptyPanel
                    icon={<Sparkles size={23} aria-hidden="true" />}
                    title={
                      filtersActive
                        ? t.results.empty.possibleEmptyFilteredTitle
                        : t.results.empty.possibleEmptyTitle
                    }
                  >
                    {filtersActive
                      ? t.results.empty.possibleEmptyFilteredText
                      : t.results.empty.possibleEmptyText}
                  </EmptyPanel>
                ) : (
                  <ol className="hit-list">
                    {filteredPossible.map((item, index) => (
                      <li
                        className="hit-row hit-row--review"
                        key={`${item.entry.rank}-${item.track.id}-${index}`}
                      >
                        <div
                          className="hit-row__rank"
                          aria-label={t.results.rows.rankAria(item.entry.rank)}
                        >
                          <span>#</span>
                          {formatNumber(item.entry.rank)}
                        </div>
                        <div className="hit-row__body">
                          <div className="hit-row__title-line">
                            <h3>{item.entry.title}</h3>
                            <span className="match-type match-type--review">
                              {t.matchTypes.needsLook}
                            </span>
                          </div>
                          <p className="hit-row__artist">
                            {item.entry.artist} <span>· {item.entry.year}</span>
                          </p>
                          <div className="hit-row__library hit-row__library--review">
                            <p>
                              <span>{t.results.rows.yourTrack}</span> {item.track.title}
                              <em> — {item.track.artist}</em>
                            </p>
                            <small>{reasonText(item, t)}</small>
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
                    <strong>{t.results.intros.versionsTitle}</strong>{" "}
                    {t.results.intros.versionsBody}
                  </p>
                </div>
                {filteredVersions.length === 0 ? (
                  <EmptyPanel
                    icon={<Info size={23} aria-hidden="true" />}
                    title={
                      filtersActive
                        ? t.results.empty.versionsEmptyFilteredTitle
                        : t.results.empty.versionsEmptyTitle
                    }
                  >
                    {filtersActive
                      ? t.results.empty.versionsEmptyFilteredText
                      : t.results.empty.versionsEmptyText}
                  </EmptyPanel>
                ) : (
                  <ol className="hit-list">
                    {filteredVersions.map((item, index) => (
                      <li
                        className="hit-row hit-row--version"
                        key={`${item.entry.rank}-${item.track.id}-${index}`}
                      >
                        <div
                          className="hit-row__rank"
                          aria-label={t.results.rows.rankAria(item.entry.rank)}
                        >
                          <span>#</span>
                          {formatNumber(item.entry.rank)}
                        </div>
                        <div className="hit-row__body">
                          <div className="hit-row__title-line">
                            <h3>{item.entry.title}</h3>
                            <span className="match-type match-type--version">
                              {t.matchTypes.versionNote}
                            </span>
                          </div>
                          <p className="hit-row__artist">
                            {item.entry.artist} <span>· {item.entry.year}</span>
                          </p>
                          <div className="hit-row__library hit-row__library--version">
                            <p>
                              <span>{t.results.rows.yourTrack}</span> {item.track.title}
                              <em> — {item.track.artist}</em>
                            </p>
                            <small>{versionNoteText(item, t)}</small>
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
                    <strong>{t.results.intros.notTitle(analysis.edition)}</strong>{" "}
                    {filteredNotInList.length > 0
                      ? t.results.intros.notBody(filteredNotInList.length)
                      : ""}
                  </p>
                </div>
                {filteredNotInList.length === 0 ? (
                  <EmptyPanel
                    icon={
                      filtersActive ? (
                        <Search size={23} aria-hidden="true" />
                      ) : (
                        <Sparkles size={23} aria-hidden="true" />
                      )
                    }
                    title={
                      filtersActive ? t.results.empty.notEmptyFilteredTitle : t.results.empty.notEmptyTitle
                    }
                  >
                    {filtersActive ? t.results.empty.notEmptyFilteredText : t.results.empty.notEmptyText}
                  </EmptyPanel>
                ) : (
                  <>
                    <ul className="miss-list">
                      {filteredNotInList.slice(0, visibleNotInList).map((track, index) => (
                        <li className="miss-row" key={`${track.id}-${index}`}>
                          <span className="miss-row__index">
                            {formatNumber(index + 1).padStart(2, "0")}
                          </span>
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
                          {t.results.searchMisc.loadMore}
                          <span>
                            {t.results.searchMisc.remaining(
                              Math.min(60, filteredNotInList.length - visibleNotInList),
                            )}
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
              <p className="eyebrow">{t.results.actions.eyebrow}</p>
              <h3>{t.results.actions.title}</h3>
            </div>
            <div className="results-actions__buttons">
              <button type="button" className="btn btn--ink" onClick={onNewScan}>
                <RefreshCw size={16} aria-hidden="true" /> {t.results.actions.changeSources}
              </button>
              <button type="button" className="btn btn--ghost" onClick={onDisconnect}>
                {t.results.actions.disconnect} <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        <section className="container method-note" aria-label={t.results.method.title}>
          <div className="method-note__icon">
            <Info size={20} aria-hidden="true" />
          </div>
          <div>
            <h2>{t.results.method.title}</h2>
            <p>
              {t.results.method.before} <strong>{t.results.method.strong}</strong>
              {t.results.method.after(providerLikedLabel, analysis.edition)}
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
