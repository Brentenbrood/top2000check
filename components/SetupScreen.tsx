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
import type { ProviderOverview } from "@/lib/providers/types";
import type { ProviderId } from "@/lib/top2000/types";
import { Logo } from "./Logo";
import { RibbonBackdrop } from "./RibbonBackdrop";
import {
  PROVIDER_META,
  ProviderGlyph,
  likedLabel,
} from "./ProviderBits";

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
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const meta = PROVIDER_META[session.provider];

  const sources = useMemo<ScanSelection[]>(() => {
    if (!overview) return [];
    const list: ScanSelection[] = [
      {
        key: "liked",
        kind: "liked",
        label: likedLabel(session.provider),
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
  }, [overview, session.provider]);

  useEffect(() => {
    if (overview) setSelected(new Set(sources.map((source) => source.key)));
  }, [overview, sources]);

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
            <span className="app-header__step">
              Step <strong>2</strong> of 3
            </span>
            <button type="button" className="btn btn--quiet btn--sm" onClick={onDisconnect}>
              <Unplug size={15} aria-hidden="true" />
              Disconnect
            </button>
          </div>
        </div>
      </header>

      <main className="container setup">
        <div className="setup__intro">
          <p className="eyebrow">Choose your sources</p>
          <h1>
            What should we check against the <em>Top 2000?</em>
          </h1>
          <p>
            Pick the parts of your library you want to compare. Everything is selected by default
            and you can switch sources off to keep the scan focused.
          </p>
        </div>

        <div className="setup__layout">
          <section className="setup-panel" aria-label="Library sources">
            <div className="account-card">
              <span className={`account-avatar account-avatar--${session.provider}`} aria-hidden="true">
                <ProviderGlyph provider={session.provider} size={22} />
              </span>
              <div className="account-card__copy">
                <span className="account-card__label">Connected read-only</span>
                <strong>{session.accountName}</strong>
                <span className="account-card__provider">
                  {meta.name} · {session.provider === "demo" ? "sample library" : "session active"}
                </span>
              </div>
              <ShieldCheck className="account-card__shield" size={22} aria-hidden="true" />
            </div>

            {loading && !overview ? (
              <div className="setup-loading" role="status" aria-live="polite">
                <span className="spinner spinner--dark" aria-hidden="true" />
                <div>
                  <strong>Opening your {meta.name} library…</strong>
                  <p>Reading your saved songs and the playlists you own.</p>
                </div>
              </div>
            ) : null}

            {error && !overview ? (
              <div className="inline-error" role="alert">
                <CircleAlert size={21} aria-hidden="true" />
                <div>
                  <strong>We couldn&apos;t open your library</strong>
                  <p>{error}</p>
                  <div className="inline-error__actions">
                    <button type="button" className="btn btn--ink btn--sm" onClick={onRetry}>
                      <RefreshCw size={15} aria-hidden="true" /> Try again
                    </button>
                    <button type="button" className="btn btn--quiet btn--sm" onClick={onDisconnect}>
                      Disconnect
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {overview ? (
              <>
                {overview.notes?.map((note) => (
                  <p className="info-note" key={note}>
                    <Info size={16} aria-hidden="true" /> {note}
                  </p>
                ))}

                <div className="source-toolbar">
                  <div>
                    <h2>Your library</h2>
                    <p>
                      {sources.length} {sources.length === 1 ? "source" : "sources"} found
                    </p>
                  </div>
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() => setAll(!allSelected)}
                  >
                    {allSelected ? "Clear all" : "Select all"}
                  </button>
                </div>

                <div className="source-group">
                  <p className="source-group__label">Always worth checking</p>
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
                        <small>Every song you saved with a heart or like.</small>
                      </span>
                      <span className="count-pill">
                        {likedSource.expectedTotal !== null
                          ? `${likedSource.expectedTotal.toLocaleString("en-US")} songs`
                          : "Counting during scan"}
                      </span>
                    </label>
                  ) : null}
                </div>

                <div className="source-group">
                  <div className="source-group__head">
                    <p className="source-group__label">Your playlists</p>
                    <span className="source-group__hint">Owned or editable only</span>
                  </div>
                  {playlistSources.length === 0 ? (
                    <div className="empty-soft">
                      <ListMusic size={18} aria-hidden="true" />
                      <p>
                        No playlists you own or can edit were found. {likedSource?.label ?? "Liked Songs"}{" "}
                        will still be checked.
                      </p>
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
                            <small>Playlist</small>
                          </span>
                          <span className="count-pill">
                            {source.expectedTotal !== null
                              ? `${source.expectedTotal.toLocaleString("en-US")} songs`
                              : "Counted during scan"}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                <div className="setup-panel__footer">
                  <div className="selection-summary">
                    <strong>
                      {selectedSources.length}{" "}
                      {selectedSources.length === 1 ? "source" : "sources"} selected
                    </strong>
                    <span>
                      {selectedSources.length === 0
                        ? "Pick at least one source to continue."
                        : hasUnknownTotal
                          ? `About ${knownTotal.toLocaleString("en-US")}+ songs to check`
                          : `About ${knownTotal.toLocaleString("en-US")} songs to check`}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn--primary btn--lg"
                    onClick={start}
                    disabled={selectedSources.length === 0 || loading}
                  >
                    Check my music <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </>
            ) : null}
          </section>

          <aside className="setup-aside" aria-label="Good to know">
            <div className="aside-card aside-card--dark">
              <RibbonBackdrop variant="aside" />
              <p className="eyebrow eyebrow--light">Good to know</p>
              <h2>
                Your library stays <em>yours.</em>
              </h2>
              <ul className="check-list check-list--light">
                <li>
                  <ShieldCheck size={17} aria-hidden="true" />
                  <span>We only ask for read access. Nothing in your account is changed.</span>
                </li>
                <li>
                  <ShieldCheck size={17} aria-hidden="true" />
                  <span>Songs are compared in your browser and are never written to a database.</span>
                </li>
                <li>
                  <ShieldCheck size={17} aria-hidden="true" />
                  <span>Disconnecting clears the session immediately.</span>
                </li>
              </ul>
            </div>

            <div className="aside-card">
              <span className="aside-card__icon">
                <Sparkles size={19} aria-hidden="true" />
              </span>
              <h3>What counts as “in the list”?</h3>
              <p>
                A song needs the right title <em>and</em> a compatible artist. Remasters and
                album labels are ignored. Live, acoustic or remix versions are flagged separately.
              </p>
              <div className="aside-legend">
                <span className="match-type match-type--hit">
                  <Check size={12} aria-hidden="true" /> Counted
                </span>
                <span className="match-type match-type--version">Version note</span>
                <span className="match-type match-type--review">Needs a look</span>
              </div>
            </div>

            <button type="button" className="back-link" onClick={onDisconnect}>
              <ArrowLeft size={15} aria-hidden="true" /> Use a different service
            </button>
          </aside>
        </div>
      </main>
    </div>
  );
}
