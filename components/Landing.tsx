"use client";

import { Fragment } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Check,
  CircleAlert,
  Disc3,
  Heart,
  ListMusic,
  Music2,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import datasetJson from "@/data/top2000/2026.json";
import { useI18n } from "@/lib/i18n";
import type { PublicProviderConfig } from "@/lib/providers/config";
import type { ProviderId, Top2000Dataset } from "@/lib/top2000/types";
import { RibbonBackdrop } from "./RibbonBackdrop";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

const dataset = datasetJson as Top2000Dataset;
const uniqueArtists = new Set(dataset.entries.map((entry) => entry.artist.toLowerCase())).size;
const yearSpan = `${Math.min(...dataset.entries.map((entry) => entry.year))}–${Math.max(
  ...dataset.entries.map((entry) => entry.year),
)}`;
const podium = dataset.entries.slice(0, 3);
const stepIcons = [ShieldCheck, ListMusic, Sparkles];

export interface LandingNotice {
  tone: "error" | "info";
  message: string;
}

export function Landing({
  config,
  notice,
  connectingProvider,
  onConnect,
  onDismissNotice,
}: {
  config: PublicProviderConfig | null;
  notice: LandingNotice | null;
  connectingProvider: ProviderId | null;
  onConnect: (provider: ProviderId) => void;
  onDismissNotice: () => void;
}) {
  const { t, formatNumber } = useI18n();
  const providers = config?.providers;
  const hasSpotify = providers?.spotify === true;
  const hasDeezer = providers?.deezer === true;
  const hasApple = providers?.apple === true;
  const providerCount = Number(hasSpotify) + Number(hasDeezer) + Number(hasApple);
  const busy = connectingProvider !== null;
  const spotifyLikedLabel = t.sources.liked("spotify");

  return (
    <div className="landing">
      <SiteHeader
        actions={
          <a className="header-link" href="#providers">
            {t.nav.checkMusic} <ArrowRight size={15} aria-hidden="true" />
          </a>
        }
      />

      <main>
        {notice ? (
          <div className="container">
            <div className={`notice notice--${notice.tone}`} role="alert">
              <CircleAlert size={18} aria-hidden="true" />
              <p>{notice.message}</p>
              <button
                type="button"
                className="icon-btn"
                onClick={onDismissNotice}
                aria-label={t.common.dismissMessage}
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}

        <section className="hero">
          <RibbonBackdrop variant="hero" />
          <div className="container hero__grid">
            <div className="hero__copy">
              <p className="eyebrow">
                <span className="eyebrow__dot" aria-hidden="true" />
                {t.landing.hero.eyebrow(dataset.edition)}
              </p>
              <h1>
                {t.landing.hero.titleA} <em>{t.landing.hero.titleEm}</em> {t.landing.hero.titleB}
              </h1>
              <p className="hero__lead">{t.landing.hero.lead(formatNumber(dataset.count))}</p>
              <div className="hero__actions">
                <a href="#providers" className="btn btn--primary btn--lg">
                  {t.nav.checkMusic} <ArrowRight size={18} aria-hidden="true" />
                </a>
                <button
                  type="button"
                  className="btn btn--ghost btn--lg"
                  onClick={() => onConnect("demo")}
                  disabled={busy}
                >
                  <Sparkles size={17} aria-hidden="true" />
                  {t.landing.hero.demoCta}
                </button>
              </div>
              <ul className="trust-list" aria-label={t.landing.hero.trustAria}>
                {t.landing.hero.trust.map((item, index) => (
                  <li key={item}>
                    {index === 0 ? (
                      <ShieldCheck size={16} aria-hidden="true" />
                    ) : (
                      <Check size={16} aria-hidden="true" />
                    )}
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="hero__visual" aria-hidden="true">
              <div className="hero-sun" />
              <div className="hero-card hero-card--back">
                <p className="hero-card__kicker">
                  <span className="live-dot" /> {t.landing.hero.edition(dataset.edition)}
                </p>
                <ol className="hero-podium">
                  {podium.map((entry) => (
                    <li key={entry.rank}>
                      <span className="hero-podium__rank">
                        {String(entry.rank).padStart(2, "0")}
                      </span>
                      <span className="hero-podium__song">
                        <strong>{entry.title}</strong>
                        <span>{entry.artist}</span>
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="hero-card__foot">{t.landing.hero.andMore(dataset.count - 3)}</p>
              </div>

              <div className="hero-card hero-card--front">
                <div className="hero-result__top">
                  <div>
                    <p className="hero-card__kicker">{t.landing.hero.exampleResult}</p>
                    <p className="hero-result__number">
                      {formatNumber(17)}<span>{t.landing.hero.hitsLabel}</span>
                    </p>
                  </div>
                  <div className="hero-stamp">
                    <span>{formatNumber(2000)}</span>
                    <small>{t.landing.hero.checkedStamp}</small>
                  </div>
                </div>
                <div className="hero-result__rows">
                  <div className="hero-result__row">
                    <span className="hero-result__icon hero-result__icon--heart">
                      <Heart size={15} />
                    </span>
                    <span className="hero-result__name">{spotifyLikedLabel}</span>
                    <span className="hero-result__bar">
                      <i style={{ width: "72%" }} />
                    </span>
                    <strong>{formatNumber(12)}</strong>
                  </div>
                  <div className="hero-result__row">
                    <span className="hero-result__icon">
                      <ListMusic size={15} />
                    </span>
                    <span className="hero-result__name">{t.landing.hero.rowRoadtrip}</span>
                    <span className="hero-result__bar">
                      <i style={{ width: "48%" }} />
                    </span>
                    <strong>{formatNumber(8)}</strong>
                  </div>
                  <div className="hero-result__row">
                    <span className="hero-result__icon">
                      <ListMusic size={15} />
                    </span>
                    <span className="hero-result__name">{t.landing.hero.rowDutch}</span>
                    <span className="hero-result__bar">
                      <i style={{ width: "31%" }} />
                    </span>
                    <strong>{formatNumber(5)}</strong>
                  </div>
                </div>
                <div className="hero-result__match">
                  <span className="rank-pill">#7</span>
                  <span>
                    <strong>Roller Coaster</strong>
                    <small>{t.landing.hero.exampleSongSub(spotifyLikedLabel)}</small>
                  </span>
                  <span className="tick-badge">
                    <Check size={13} /> {t.landing.hero.hitBadge}
                  </span>
                </div>
              </div>

              <div className="hero-sticker">
                <span>
                  {t.landing.hero.stickerA}
                  <br />
                  <em>{t.landing.hero.stickerB}</em>
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className="ticker" aria-hidden="true">
          <div className="ticker__track">
            {[0, 1].map((group) => (
              <div className="ticker__group" key={group}>
                {t.landing.ticker.map((item) => (
                  <Fragment key={item}>
                    <span>{item}</span>
                    <Sparkles size={15} />
                  </Fragment>
                ))}
              </div>
            ))}
          </div>
        </div>

        <section id="providers" className="section providers-section">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="eyebrow">{t.landing.providersSection.eyebrow}</p>
                <h2>
                  {t.landing.providersSection.titleA}{" "}
                  <em>{t.landing.providersSection.titleEm}</em>{" "}
                  {t.landing.providersSection.titleB}
                </h2>
              </div>
              <p className="section-heading__side">{t.landing.providersSection.side}</p>
            </div>

            {providerCount > 0 ? (
              <div className={`provider-grid provider-grid--count-${providerCount}`}>
                {hasSpotify ? (
                  <button
                    type="button"
                    className="provider-card provider-card--spotify"
                    onClick={() => onConnect("spotify")}
                    disabled={busy}
                    aria-label={t.landing.providersSection.continueSpotify}
                  >
                    <span className="provider-card__top">
                      <span className="provider-icon provider-icon--spotify">
                        <Music2 size={25} aria-hidden="true" />
                      </span>
                      <span className="provider-state">
                        {busy ? (
                          t.landing.providersSection.starting
                        ) : (
                          <>
                            {t.landing.providersSection.popular}{" "}
                            <ArrowUpRight size={15} aria-hidden="true" />
                          </>
                        )}
                      </span>
                    </span>
                    <span className="provider-card__name">Spotify</span>
                    <span className="provider-card__desc">
                      {t.landing.providersSection.spotifyDesc}
                    </span>
                    <span className="provider-card__action">
                      {t.landing.providersSection.continueSpotify}
                      <span className="provider-card__arrow">
                        <ArrowRight size={19} aria-hidden="true" />
                      </span>
                    </span>
                  </button>
                ) : null}

                {hasDeezer ? (
                  <button
                    type="button"
                    className="provider-card provider-card--deezer"
                    onClick={() => onConnect("deezer")}
                    disabled={busy}
                    aria-label={t.landing.providersSection.continueDeezer}
                  >
                    <span className="provider-card__top">
                      <span className="provider-icon provider-icon--deezer">
                        <AudioLines size={24} aria-hidden="true" />
                      </span>
                    </span>
                    <span className="provider-card__name">Deezer</span>
                    <span className="provider-card__desc">
                      {t.landing.providersSection.deezerDesc}
                    </span>
                    <span className="provider-card__action">
                      {t.landing.providersSection.continueDeezer}
                      <span className="provider-card__arrow">
                        <ArrowRight size={19} aria-hidden="true" />
                      </span>
                    </span>
                  </button>
                ) : null}

                {hasApple ? (
                  <button
                    type="button"
                    className="provider-card provider-card--apple"
                    onClick={() => onConnect("apple")}
                    disabled={busy}
                    aria-label={t.landing.providersSection.continueApple}
                  >
                    <span className="provider-card__top">
                      <span className="provider-icon provider-icon--apple">
                        <Disc3 size={24} aria-hidden="true" />
                      </span>
                      <span className="provider-card__tag">
                        {t.landing.providersSection.requiresSubscription}
                      </span>
                    </span>
                    <span className="provider-card__name">Apple Music</span>
                    <span className="provider-card__desc">
                      {t.landing.providersSection.appleDesc}
                    </span>
                    <span className="provider-card__action">
                      {connectingProvider === "apple"
                        ? t.landing.providersSection.openingApple
                        : t.landing.providersSection.continueApple}
                      <span className="provider-card__arrow">
                        <ArrowRight size={19} aria-hidden="true" />
                      </span>
                    </span>
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="providers-empty" role="status">
                <span className="providers-empty__icon" aria-hidden="true">
                  <AudioLines size={20} />
                </span>
                <div>
                  <strong>{t.landing.providersSection.emptyTitle}</strong>
                  <p>{t.landing.providersSection.emptyText}</p>
                </div>
              </div>
            )}

            <div className="demo-strip">
              <div className="demo-strip__copy">
                <span className="demo-strip__icon">
                  <Sparkles size={18} aria-hidden="true" />
                </span>
                <p>
                  <strong>{t.landing.providersSection.demoStrong}</strong>{" "}
                  {t.landing.providersSection.demoText}
                </p>
              </div>
              <button
                type="button"
                className="btn btn--ink btn--sm"
                onClick={() => onConnect("demo")}
                disabled={busy}
              >
                {t.landing.providersSection.demoButton} <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>

            {providerCount > 0 ? (
              <p className="providers-footnote">{t.landing.providersSection.footnote}</p>
            ) : null}
          </div>
        </section>

        <section id="how-it-works" className="section how-section">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="eyebrow">{t.landing.how.eyebrow}</p>
                <h2>
                  {t.landing.how.titleA} <em>{t.landing.how.titleEm}</em>
                </h2>
              </div>
            </div>

            <div className="steps-grid">
              {t.landing.how.steps.map((step, index) => {
                const StepIcon = stepIcons[index] ?? Sparkles;
                return (
                  <article
                    className={`step-card${index === 2 ? " step-card--accent" : ""}`}
                    key={step.title}
                  >
                    <span className="step-card__num">{String(index + 1).padStart(2, "0")}</span>
                    <span className="step-card__icon">
                      <StepIcon size={22} aria-hidden="true" />
                    </span>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </article>
                );
              })}
            </div>

            <div className="match-panel">
              <RibbonBackdrop variant="panel" />
              <div className="match-panel__intro">
                <p className="eyebrow eyebrow--light">{t.landing.how.match.eyebrow}</p>
                <h3>
                  {t.landing.how.match.titleA} <em>{t.landing.how.match.titleEm}</em>
                </h3>
                <p>{t.landing.how.match.body}</p>
              </div>
              <ul className="match-panel__list">
                {t.landing.how.match.items.map((item) => {
                  const badgeClass =
                    item.badge === "counted"
                      ? "match-type--hit"
                      : item.badge === "versionNote"
                        ? "match-type--version"
                        : "match-type--review";
                  const badgeLabel =
                    item.badge === "counted"
                      ? t.matchTypes.counted
                      : item.badge === "versionNote"
                        ? t.matchTypes.versionNote
                        : t.matchTypes.needsLook;
                  return (
                    <li key={item.title}>
                      <span className={`match-type ${badgeClass}`}>
                        {item.badge === "counted" ? <Check size={13} aria-hidden="true" /> : null}
                        {badgeLabel}
                      </span>
                      <div>
                        <strong>{item.title}</strong>
                        <p>{item.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>

        <section className="manifesto">
          <RibbonBackdrop variant="cta" />
          <div className="container manifesto__inner">
            <div className="manifesto__quote">
              <p className="eyebrow eyebrow--light">
                {t.landing.manifesto.eyebrow(dataset.edition)}
              </p>
              <p className="manifesto__big">
                {t.landing.manifesto.songs(dataset.count)}
                <br />
                <em>{t.landing.manifesto.artists(uniqueArtists)}</em>
                <br />
                {t.landing.manifesto.years(yearSpan)}
              </p>
            </div>
            <div className="manifesto__copy">
              <p>{t.landing.manifesto.body}</p>
              <a href="#providers" className="btn btn--cream">
                {t.landing.manifesto.cta} <ArrowRight size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
