"use client";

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
import type { Top2000Dataset } from "@/lib/top2000/types";
import type { PublicProviderConfig } from "@/lib/providers/config";
import type { ProviderId } from "@/lib/top2000/types";
import { RibbonBackdrop } from "./RibbonBackdrop";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

const dataset = datasetJson as Top2000Dataset;
const uniqueArtists = new Set(dataset.entries.map((entry) => entry.artist.toLowerCase())).size;
const yearSpan = `${Math.min(...dataset.entries.map((entry) => entry.year))}–${Math.max(
  ...dataset.entries.map((entry) => entry.year),
)}`;
const podium = dataset.entries.slice(0, 3);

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
  const providers = config?.providers;
  const hasSpotify = providers?.spotify === true;
  const hasDeezer = providers?.deezer === true;
  const hasApple = providers?.apple === true;
  const providerCount = Number(hasSpotify) + Number(hasDeezer) + Number(hasApple);
  const busy = connectingProvider !== null;

  return (
    <div className="landing">
      <SiteHeader
        actions={
          <a className="header-link" href="#providers">
            Check my music <ArrowRight size={15} aria-hidden="true" />
          </a>
        }
      />

      <main>
        {notice ? (
          <div className="container">
            <div className={`notice notice--${notice.tone}`} role="alert">
              <CircleAlert size={18} aria-hidden="true" />
              <p>{notice.message}</p>
              <button type="button" className="icon-btn" onClick={onDismissNotice} aria-label="Dismiss message">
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
                NPO Radio 2 · Top 2000 · Editie {dataset.edition}
              </p>
              <h1>
                How much of <em>your</em> music made the Top 2000?
              </h1>
              <p className="hero__lead">
                Connect your streaming account. We check every song you&apos;ve liked and every
                track in your own playlists against all {dataset.count.toLocaleString("en-US")}{" "}
                songs on this year&apos;s list.
              </p>
              <div className="hero__actions">
                <a href="#providers" className="btn btn--primary btn--lg">
                  Check my music <ArrowRight size={18} aria-hidden="true" />
                </a>
                <button
                  type="button"
                  className="btn btn--ghost btn--lg"
                  onClick={() => onConnect("demo")}
                  disabled={busy}
                >
                  <Sparkles size={17} aria-hidden="true" />
                  Explore the demo
                </button>
              </div>
              <ul className="trust-list" aria-label="Privacy highlights">
                <li>
                  <ShieldCheck size={16} aria-hidden="true" /> Read-only access
                </li>
                <li>
                  <Check size={16} aria-hidden="true" /> Library never stored
                </li>
                <li>
                  <Check size={16} aria-hidden="true" /> Results in seconds
                </li>
              </ul>
            </div>

            <div className="hero__visual" aria-hidden="true">
              <div className="hero-sun" />
              <div className="hero-card hero-card--back">
                <p className="hero-card__kicker">
                  <span className="live-dot" /> Editie {dataset.edition}
                </p>
                <ol className="hero-podium">
                  {podium.map((entry) => (
                    <li key={entry.rank}>
                      <span className="hero-podium__rank">{String(entry.rank).padStart(2, "0")}</span>
                      <span className="hero-podium__song">
                        <strong>{entry.title}</strong>
                        <span>{entry.artist}</span>
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="hero-card__foot">…and 1,997 more</p>
              </div>

              <div className="hero-card hero-card--front">
                <div className="hero-result__top">
                  <div>
                    <p className="hero-card__kicker">Example result</p>
                    <p className="hero-result__number">
                      17<span>hits</span>
                    </p>
                  </div>
                  <div className="hero-stamp">
                    <span>2,000</span>
                    <small>checked</small>
                  </div>
                </div>
                <div className="hero-result__rows">
                  <div className="hero-result__row">
                    <span className="hero-result__icon hero-result__icon--heart">
                      <Heart size={15} />
                    </span>
                    <span className="hero-result__name">Liked Songs</span>
                    <span className="hero-result__bar">
                      <i style={{ width: "72%" }} />
                    </span>
                    <strong>12</strong>
                  </div>
                  <div className="hero-result__row">
                    <span className="hero-result__icon">
                      <ListMusic size={15} />
                    </span>
                    <span className="hero-result__name">Roadtrip</span>
                    <span className="hero-result__bar">
                      <i style={{ width: "48%" }} />
                    </span>
                    <strong>8</strong>
                  </div>
                  <div className="hero-result__row">
                    <span className="hero-result__icon">
                      <ListMusic size={15} />
                    </span>
                    <span className="hero-result__name">Dutch classics</span>
                    <span className="hero-result__bar">
                      <i style={{ width: "31%" }} />
                    </span>
                    <strong>5</strong>
                  </div>
                </div>
                <div className="hero-result__match">
                  <span className="rank-pill">#7</span>
                  <span>
                    <strong>Roller Coaster</strong>
                    <small>Danny Vera · in Liked Songs</small>
                  </span>
                  <span className="tick-badge">
                    <Check size={13} /> Hit
                  </span>
                </div>
              </div>

              <div className="hero-sticker">
                <span>
                  Jouw muziek,
                  <br />
                  <em>de lijst.</em>
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className="ticker" aria-hidden="true">
          <div className="ticker__track">
            {[0, 1].map((group) => (
              <div className="ticker__group" key={group}>
                <span>{dataset.count.toLocaleString("en-US")} songs</span>
                <Sparkles size={15} />
                <span>Liked Songs</span>
                <Sparkles size={15} />
                <span>Your own playlists</span>
                <Sparkles size={15} />
                <span>One honest check</span>
                <Sparkles size={15} />
                <span>Editie {dataset.edition}</span>
                <Sparkles size={15} />
              </div>
            ))}
          </div>
        </div>

        <section id="providers" className="section providers-section">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Pick your service</p>
                <h2>
                  Where does <em>your</em> music live?
                </h2>
              </div>
              <p className="section-heading__side">
                Read-only access. We never change your library, follow anyone or touch your
                playlists.
              </p>
            </div>

            {providerCount > 0 ? (
              <div className={`provider-grid provider-grid--count-${providerCount}`}>
                {hasSpotify ? (
                  <button
                    type="button"
                    className="provider-card provider-card--spotify"
                    onClick={() => onConnect("spotify")}
                    disabled={busy}
                    aria-label="Continue with Spotify"
                  >
                    <span className="provider-card__top">
                      <span className="provider-icon provider-icon--spotify">
                        <Music2 size={25} aria-hidden="true" />
                      </span>
                      <span className="provider-state">
                        {busy ? (
                          "Starting…"
                        ) : (
                          <>
                            Most popular <ArrowUpRight size={15} aria-hidden="true" />
                          </>
                        )}
                      </span>
                    </span>
                    <span className="provider-card__name">Spotify</span>
                    <span className="provider-card__desc">
                      Liked Songs and playlists you own or collaborate on.
                    </span>
                    <span className="provider-card__action">
                      Continue with Spotify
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
                    aria-label="Continue with Deezer"
                  >
                    <span className="provider-card__top">
                      <span className="provider-icon provider-icon--deezer">
                        <AudioLines size={24} aria-hidden="true" />
                      </span>
                      <span className="provider-card__tag">Official API</span>
                    </span>
                    <span className="provider-card__name">Deezer</span>
                    <span className="provider-card__desc">
                      Favourite tracks and the playlists you created.
                    </span>
                    <span className="provider-card__action">
                      Continue with Deezer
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
                    aria-label="Continue with Apple Music"
                  >
                    <span className="provider-card__top">
                      <span className="provider-icon provider-icon--apple">
                        <Disc3 size={24} aria-hidden="true" />
                      </span>
                      <span className="provider-card__tag">Requires subscription</span>
                    </span>
                    <span className="provider-card__name">Apple Music</span>
                    <span className="provider-card__desc">
                      Library Songs and playlists you can edit.
                    </span>
                    <span className="provider-card__action">
                      {connectingProvider === "apple"
                        ? "Opening Apple sign-in…"
                        : "Continue with Apple Music"}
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
                  <strong>No streaming services available yet</strong>
                  <p>
                    Streaming sign-in isn&apos;t configured on this deployment. You can still
                    explore the demo library below.
                  </p>
                </div>
              </div>
            )}

            <div className="demo-strip">
              <div className="demo-strip__copy">
                <span className="demo-strip__icon">
                  <Sparkles size={18} aria-hidden="true" />
                </span>
                <p>
                  <strong>Just here to look around?</strong> The demo library works without any
                  account and shows every part of the result.
                </p>
              </div>
              <button
                type="button"
                className="btn btn--ink btn--sm"
                onClick={() => onConnect("demo")}
                disabled={busy}
              >
                Open demo library <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>

            <p className="providers-footnote">
              {providerCount > 0
                ? "Provider connections are read-only and never ask for write or playback permissions. Only services available on this deployment are shown."
                : "Streaming services appear here automatically once they are configured for this deployment."}
            </p>
          </div>
        </section>

        <section id="how-it-works" className="section how-section">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="eyebrow">How it works</p>
                <h2>
                  From your library to the countdown in <em>three steps.</em>
                </h2>
              </div>
            </div>

            <div className="steps-grid">
              <article className="step-card">
                <span className="step-card__num">01</span>
                <span className="step-card__icon">
                  <ShieldCheck size={22} aria-hidden="true" />
                </span>
                <h3>Connect, read-only</h3>
                <p>
                  Sign in with your streaming account. We only request permission to read your
                  saved music and playlists.
                </p>
              </article>
              <article className="step-card">
                <span className="step-card__num">02</span>
                <span className="step-card__icon">
                  <ListMusic size={22} aria-hidden="true" />
                </span>
                <h3>Choose what to check</h3>
                <p>
                  Liked Songs are included automatically. Tick the playlists you want to compare
                  — playlists you merely follow are left out.
                </p>
              </article>
              <article className="step-card step-card--accent">
                <span className="step-card__num">03</span>
                <span className="step-card__icon">
                  <Sparkles size={22} aria-hidden="true" />
                </span>
                <h3>See every hit</h3>
                <p>
                  Each match is shown with its list position, the playlists it appears in and a
                  clear note when something is only a near match.
                </p>
              </article>
            </div>

            <div className="match-panel">
              <RibbonBackdrop variant="panel" />
              <div className="match-panel__intro">
                <p className="eyebrow eyebrow--light">Matching, minus the guesswork</p>
                <h3>
                  Same song? Or just the <em>same title?</em>
                </h3>
                <p>
                  Covers by other artists shouldn&apos;t count. A remaster should. A live version
                  deserves a note, not a silent yes. Our matcher treats each case on its own
                  merits.
                </p>
              </div>
              <ul className="match-panel__list">
                <li>
                  <span className="match-type match-type--hit">
                    <Check size={13} aria-hidden="true" /> Counted
                  </span>
                  <div>
                    <strong>Exact or close match</strong>
                    <p>Same title and compatible artist. Remasters and album labels are ignored.</p>
                  </div>
                </li>
                <li>
                  <span className="match-type match-type--version">Version note</span>
                  <div>
                    <strong>Different version</strong>
                    <p>A live, acoustic or remix version is listed instead of the one you have.</p>
                  </div>
                </li>
                <li>
                  <span className="match-type match-type--review">Needs a look</span>
                  <div>
                    <strong>Possible match</strong>
                    <p>Kept separate and never added to your headline count.</p>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="manifesto">
          <RibbonBackdrop variant="cta" />
          <div className="container manifesto__inner">
            <div className="manifesto__quote">
              <p className="eyebrow eyebrow--light">Editie {dataset.edition} in numbers</p>
              <p className="manifesto__big">
                {dataset.count.toLocaleString("en-US")} songs.
                <br />
                <em>{uniqueArtists} artists.</em>
                <br />
                {yearSpan}.
              </p>
            </div>
            <div className="manifesto__copy">
              <p>
                The list is the list. No voting, no predictions and no “maybe it should be in
                there”. We compare your library against the official {dataset.edition} Top 2000
                and show you exactly where you landed.
              </p>
              <a href="#providers" className="btn btn--cream">
                Find your place on the list <ArrowRight size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
