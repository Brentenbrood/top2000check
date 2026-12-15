"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  Check,
  CircleAlert,
  Heart,
  Info,
  ListMusic,
  RefreshCw,
  ShieldCheck,
  Unplug,
} from "lucide-react";
import type { ScanProgressState } from "@/lib/client/scan";
import { Logo } from "./Logo";
import { PROVIDER_META, likedLabel } from "./ProviderBits";
import type { ClientSession } from "./SetupScreen";

export interface ScanErrorInfo {
  code: string;
  message: string;
  sourceLabel: string | null;
}

function ScannedCount({ value, className = "" }: { value: number; className?: string }) {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    setShown(value);
  }, [value]);
  return <span className={className}>{shown.toLocaleString("en-US")}</span>;
}

export function ScanningScreen({
  session,
  state,
  error,
  comparing,
  onCancel,
  onRetry,
  onBack,
  onReconnect,
}: {
  session: ClientSession;
  state: ScanProgressState;
  error: ScanErrorInfo | null;
  comparing: boolean;
  onCancel: () => void;
  onRetry: () => void;
  onBack: () => void;
  onReconnect: () => void;
}) {
  const meta = PROVIDER_META[session.provider];
  const metaSource = likedLabel(session.provider);
  const currentSource = state.sources.find((source) => source.key === state.currentKey);
  const doneCount = state.sources.filter((source) => source.status === "done").length;
  const requiresReconnect = error?.code === "reauth_required";
  const allSourcesDone = state.sources.length > 0 && state.sources.every((source) => source.status === "done");

  // Weight each source so progress stays honest when some playlist totals are
  // unknown up front (Apple Music). Unknown-total playlists get a nominal
  // weight; they only contribute when their pages are actually processed.
  const weightFor = (expectedTotal: number | null) =>
    expectedTotal !== null ? Math.max(expectedTotal, 1) : 100;
  const totalUnits = state.sources.reduce(
    (sum, source) => sum + weightFor(source.expectedTotal),
    0,
  );
  const doneUnits = state.sources.reduce((sum, source) => {
    const weight = weightFor(source.expectedTotal);
    if (source.status === "done") return sum + weight;
    if (source.status === "scanning") {
      return sum + Math.min(weight, source.processed);
    }
    return sum;
  }, 0);
  const rawPercent = totalUnits > 0 ? Math.round((doneUnits / totalUnits) * 100) : 0;
  const percent = comparing || allSourcesDone ? 100 : Math.min(99, rawPercent);

  const statusLabel = useMemo(() => {
    if (error) return "Scan paused";
    if (comparing) return "Comparing with all 2,000 songs on the list…";
    if (currentSource) return `Reading ${currentSource.label}…`;
    return "Finishing up…";
  }, [comparing, currentSource, error]);

  return (
    <div className="app-shell app-shell--scan">
      <header className="app-header">
        <div className="container app-header__inner">
          <Logo light />
          <div className="app-header__right">
            <span className="app-header__step">
              Step <strong>3</strong> of 3
            </span>
          </div>
        </div>
      </header>

      <main className="container scanning">
        <div className="scan-card">
          <div className="scan-card__head">
            <div>
              <p className="eyebrow">{meta.name} · Editie 2026</p>
              <h1>
                {error ? (
                  "The scan needs a moment."
                ) : comparing ? (
                  <>
                    Comparing your music with <em>the list.</em>
                  </>
                ) : (
                  <>
                    Checking your music against <em>the list.</em>
                  </>
                )}
              </h1>
              <p className="scan-card__status" aria-live="polite">
                {!error && !comparing ? <span className="spinner spinner--dark" aria-hidden="true" /> : null}
                {statusLabel}
              </p>
            </div>
            <div
              className="scan-meter"
              aria-label={`${percent}% complete`}
              style={{ "--progress": percent } as CSSProperties}
            >
              <span className="scan-meter__num">{percent}%</span>
              <span className="scan-meter__label">
                {doneCount} of {state.sources.length} sources
              </span>
            </div>
          </div>

          <div
            className="progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label="Scan progress"
          >
            <span style={{ width: `${percent}%` }} />
          </div>

          <div className="scan-totals">
            <div>
              <ScannedCount value={state.uniqueTracks} className="scan-totals__num" />
              <span>unique songs found</span>
            </div>
            <div>
              <ScannedCount value={state.totalProcessed} className="scan-totals__num" />
              <span>
                {state.hasUnknownTotals
                  ? "items read so far"
                  : state.totalExpectedKnown > 0
                    ? `items read of ${state.totalExpectedKnown.toLocaleString("en-US")}`
                    : "items read"}
              </span>
            </div>
            <div>
              <span className="scan-totals__num">2,000</span>
              <span>list entries to compare</span>
            </div>
          </div>

          {state.notice && !error ? (
            <div className="scan-notice" role="status">
              <Info size={16} aria-hidden="true" /> {state.notice}
            </div>
          ) : null}

          {error ? (
            <div className="scan-error" role="alert">
              <span className="scan-error__icon">
                <CircleAlert size={22} aria-hidden="true" />
              </span>
              <div>
                <strong>
                  {requiresReconnect
                    ? "Your streaming session has expired"
                    : error.sourceLabel
                      ? `We couldn't finish reading “${error.sourceLabel}”`
                      : "We couldn't finish the scan"}
                </strong>
                <p>{error.message}</p>
                <div className="scan-error__actions">
                  {requiresReconnect ? (
                    <button type="button" className="btn btn--primary btn--sm" onClick={onReconnect}>
                      <Unplug size={15} aria-hidden="true" /> Reconnect {meta.name}
                    </button>
                  ) : (
                    <button type="button" className="btn btn--primary btn--sm" onClick={onRetry}>
                      <RefreshCw size={15} aria-hidden="true" /> Try again
                    </button>
                  )}
                  <button type="button" className="btn btn--quiet btn--sm" onClick={onBack}>
                    <ArrowLeft size={15} aria-hidden="true" /> Back to sources
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          <ul className="scan-sources" aria-label="Sources being checked">
            {state.sources.map((source) => {
              const isCurrent = source.key === state.currentKey;
              return (
                <li
                  key={source.key}
                  className={`scan-source${isCurrent ? " is-current" : ""}${
                    source.status === "done" ? " is-done" : ""
                  }`}
                >
                  <span className="scan-source__status" aria-hidden="true">
                    {source.status === "done" ? (
                      <Check size={15} />
                    ) : source.status === "scanning" && !error ? (
                      <span className="spinner spinner--dark" />
                    ) : error && isCurrent ? (
                      <CircleAlert size={16} />
                    ) : (
                      <span className="scan-source__dot" />
                    )}
                  </span>
                  <span className="scan-source__icon">
                    {source.kind === "liked" ? (
                      <Heart size={17} aria-hidden="true" />
                    ) : (
                      <ListMusic size={17} aria-hidden="true" />
                    )}
                  </span>
                  <span className="scan-source__copy">
                    <strong>{source.kind === "liked" ? metaSource : source.label}</strong>
                    <small>
                      {source.status === "done"
                        ? "Finished"
                        : source.status === "scanning"
                          ? error
                            ? "Paused"
                            : "Reading now"
                          : "Up next"}
                    </small>
                  </span>
                  <span className="scan-source__count">
                    {Math.min(source.processed, source.expectedTotal ?? source.processed).toLocaleString(
                      "en-US",
                    )}
                    {source.expectedTotal !== null
                      ? ` / ${source.expectedTotal.toLocaleString("en-US")}`
                      : " read"}
                  </span>
                </li>
              );
            })}
          </ul>

          {!error ? (
            <div className="scan-card__foot">
              <p>
                <ShieldCheck size={16} aria-hidden="true" /> Keep this tab open while we read. Your
                songs are compared in this browser and are not saved.
              </p>
              {!comparing ? (
                <button type="button" className="text-btn" onClick={onCancel}>
                  Cancel scan
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
