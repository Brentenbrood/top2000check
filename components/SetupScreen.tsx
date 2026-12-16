"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  Heart,
  Info,
  ListMusic,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Unplug,
} from "lucide-react";
import type { ScanSelection } from "@/lib/client/scan";
import { useI18n } from "@/lib/i18n";
import type { ProviderOverview } from "@/lib/providers/types";
import type { ProviderId } from "@/lib/top2000/types";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { RibbonBackdrop } from "./RibbonBackdrop";
import { PROVIDER_META, ProviderGlyph } from "./ProviderBits";

export interface ClientSession {
  provider: ProviderId;
  accountName: string;
}

export function SetupScreen({
  session,
  overview,
  loading,
  error,
  onRetry,
  onDisconnect,
  onStart,
}: {
  session: ClientSession;
  overview: ProviderOverview | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onDisconnect: () => void;
  onStart: (selections: ScanSelection[]) => void;
}) {
  const { t, formatNumber } = useI18n();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const isDemo = session.provider === "demo";
  const providerName = isDemo ? t.providers.demo : PROVIDER_META[session.provider].name;
  const likedName = t.sources.liked(session.provider);

  const sources = useMemo<ScanSelection[]>(() => {
    if (!overview) return [];
    const list: ScanSelection[] = [
      {
        key: "liked",
        kind: "liked",
        label: likedName,
        expectedTotal: overview.likedCount,
      },
    ];
    for (const playlist of overview.playlists) {
      list.push({
        key: `playlist:${playlist.id}`,
        kind: "playlist",
        playlistId: playlist.id,
        label: playlist.name,
        expectedTotal: playlist.trackCount,
      });
    }
    return list;
  }, [overview, likedName]);

  useEffect(() => {
    if (!overview) return;
    setSelected(
      new Set([
        "liked",
        ...overview.playlists.map((playlist) => `playlist:${playlist.id}`),
      ]),
    );
  }, [overview]);

  const likedSource = sources.find((source) => source.kind === "liked");
  const playlistSources = sources.filter((source) => source.kind === "playlist");
  const selectedSources = sources.filter((source) => selected.has(source.key));
  const knownTotal = selectedSources.reduce(
    (sum, source) => sum + (typeof source.expectedTotal === "number" ? source.expectedTotal : 0),
    0,
  );
  const hasUnknownTotal = selectedSources.some((source) => source.expectedTotal === null);
  const allSelected = selectedSources.length === sources.length && sources.length > 0;

  const toggle = (key: string) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const setAll = (checked: boolean) => {
    setSelected(checked ? new Set(sources.map((source) => source.key)) : new Set());
  };

  const start = () => {
    if (selectedSources.length === 0) return;
    onStart(selectedSources);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="container app-header__inner">
          <Logo light />
          <div className="app-header__right">
            <LanguageSwitcher />
            <span className="app-header__step">{t.common.stepOf(2, 3)}</span>
            <button type="button" className="btn btn--quiet btn--sm" onClick={onDisconnect}>
              <Unplug size={15} aria-hidden="true" />
              {t.common.disconnect}
            </button>
          </div>
        </div>
      </header>

      <main className="container setup">
        <div className="setup__intro">
          <p className="eyebrow">{t.setup.eyebrow}</p>
          <h1>
            {t.setup.titleA} <em>{t.setup.titleEm}</em>
          </h1>
          <p>{t.setup.intro}</p>
        </div>

        <div className="setup__layout">
          <section className="setup-panel" aria-label={t.setup.panelAria}>
            <div className="account-card">
              <span className={`account-avatar account-avatar--${session.provider}`} aria-hidden="true">
                <ProviderGlyph provider={session.provider} size={22} />
              </span>
              <div className="account-card__copy">
                <span className="account-card__label">{t.setup.connectedLabel}</span>
                <strong>
                  {isDemo
                    ? t.setup.demoAccount
                    : session.provider === "apple"
                      ? t.setup.appleAccount
                      : session.accountName}
                </strong>
                <span className="account-card__provider">
                  {isDemo ? t.setup.demoSub : t.setup.sessionSub(providerName)}
                </span>
              </div>
              <ShieldCheck className="account-card__shield" size={22} aria-hidden="true" />
            </div>

            {loading && !overview ? (
              <div className="setup-loading" role="status" aria-live="polite">
                <span className="spinner spinner--dark" aria-hidden="true" />
                <div>
                  <strong>{t.setup.loadingTitle(providerName)}</strong>
                  <p>{t.setup.loadingText}</p>
                </div>
              </div>
            ) : null}

            {error && !overview ? (
              <div className="inline-error" role="alert">
                <CircleAlert size={21} aria-hidden="true" />
                <div>
                  <strong>{t.setup.errorTitle}</strong>
                  <p>{error}</p>
                  <div className="inline-error__actions">
                    <button type="button" className="btn btn--ink btn--sm" onClick={onRetry}>
                      <RefreshCw size={15} aria-hidden="true" /> {t.common.tryAgain}
                    </button>
                    <button type="button" className="btn btn--quiet btn--sm" onClick={onDisconnect}>
                      {t.common.disconnect}
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {overview ? (
              <>
                {session.provider === "apple" ? (
                  <p className="info-note">
                    <Info size={16} aria-hidden="true" /> {t.setup.appleNote}
                  </p>
                ) : null}

                <div className="source-toolbar">
                  <div>
                    <h2>{t.setup.libraryTitle}</h2>
                    <p>{t.setup.sourcesFound(sources.length)}</p>
                  </div>
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() => setAll(!allSelected)}
                  >
                    {allSelected ? t.setup.clearAll : t.setup.selectAll}
                  </button>
                </div>

                <div className="source-group">
                  <p className="source-group__label">{t.setup.likedGroupLabel}</p>
                  {likedSource ? (
                    <label className="source-row source-row--liked">
                      <input
                        type="checkbox"
                        name={likedSource.key}
                        checked={selected.has(likedSource.key)}
                        onChange={() => toggle(likedSource.key)}
                      />
                      <span className="custom-check" aria-hidden="true">
                        <Check size={14} />
                      </span>
                      <span className="source-row__icon source-row__icon--liked">
                        <Heart size={19} aria-hidden="true" />
                      </span>
                      <span className="source-row__copy">
                        <strong>{likedSource.label}</strong>
                        <small>{t.setup.likedHelp}</small>
                      </span>
                      <span className="count-pill">
                        {likedSource.expectedTotal !== null
                          ? t.common.songCount(likedSource.expectedTotal)
                          : t.setup.countedDuringScan}
                      </span>
                    </label>
                  ) : null}
                </div>

                <div className="source-group">
                  <div className="source-group__head">
                    <p className="source-group__label">{t.setup.playlistsGroupLabel}</p>
                    <span className="source-group__hint">{t.setup.playlistsHint}</span>
                  </div>
                  {playlistSources.length === 0 ? (
                    <div className="empty-soft">
                      <ListMusic size={18} aria-hidden="true" />
                      <p>{t.setup.noPlaylists(likedName)}</p>
                    </div>
                  ) : (
                    <div className="source-list" tabIndex={-1}>
                      {playlistSources.map((source) => (
                        <label className="source-row" key={source.key}>
                          <input
                            type="checkbox"
                            name={source.key}
                            checked={selected.has(source.key)}
                            onChange={() => toggle(source.key)}
                          />
                          <span className="custom-check" aria-hidden="true">
                            <Check size={14} />
                          </span>
                          <span className="source-row__icon">
                            <ListMusic size={18} aria-hidden="true" />
                          </span>
                          <span className="source-row__copy">
                            <strong>{source.label}</strong>
                            <small>{t.sources.playlistKind}</small>
                          </span>
                          <span className="count-pill">
                            {source.expectedTotal !== null
                              ? t.common.songCount(source.expectedTotal)
                              : t.setup.countedDuringScan}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                <div className="setup-panel__footer">
                  <div className="selection-summary">
                    <strong>{t.setup.footerSources(selectedSources.length)}</strong>
                    <span>
                      {selectedSources.length === 0
                        ? t.setup.footerPickAtLeastOne
                        : t.setup.footerAboutSongs(formatNumber(knownTotal), hasUnknownTotal)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn--primary btn--lg"
                    onClick={start}
                    disabled={selectedSources.length === 0 || loading}
                  >
                    {t.setup.checkButton} <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </>
            ) : null}
          </section>

          <aside className="setup-aside" aria-label={t.setup.aside.knowEyebrow}>
            <div className="aside-card aside-card--dark">
              <RibbonBackdrop variant="aside" />
              <p className="eyebrow eyebrow--light">{t.setup.aside.knowEyebrow}</p>
              <h2>
                {t.setup.aside.knowTitleA} <em>{t.setup.aside.knowTitleEm}</em>
              </h2>
              <ul className="check-list check-list--light">
                {t.setup.aside.checks.map((check) => (
                  <li key={check}>
                    <ShieldCheck size={17} aria-hidden="true" />
                    <span>{check}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="aside-card">
              <span className="aside-card__icon">
                <Sparkles size={19} aria-hidden="true" />
              </span>
              <h3>{t.setup.aside.whatTitle}</h3>
              <p>{t.setup.aside.whatText}</p>
              <div className="aside-legend">
                <span className="match-type match-type--hit">
                  <Check size={12} aria-hidden="true" /> {t.matchTypes.counted}
                </span>
                <span className="match-type match-type--version">{t.matchTypes.versionNote}</span>
                <span className="match-type match-type--review">{t.matchTypes.needsLook}</span>
              </div>
            </div>

            <button type="button" className="back-link" onClick={onDisconnect}>
              <ArrowLeft size={15} aria-hidden="true" /> {t.setup.aside.back}
            </button>
          </aside>
        </div>
      </main>
    </div>
  );
}
