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
import { useI18n } from "@/lib/i18n";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { PROVIDER_META } from "./ProviderBits";
import type { ClientSession } from "./SetupScreen";

export interface ScanErrorInfo {
  code: string;
  message: string;
  sourceLabel: string | null;
}

function ScannedCount({ value, className = "" }: { value: number; className?: string }) {
  const { formatNumber } = useI18n();
  const [shown, setShown] = useState(value);
  useEffect(() => {
    setShown(value);
  }, [value]);
  return <span className={className}>{formatNumber(shown)}</span>;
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
  const { t, formatNumber } = useI18n();
  const providerName =
    session.provider === "demo" ? t.providers.demo : PROVIDER_META[session.provider].name;
  const likedName = t.sources.liked(session.provider);
  const currentSource = state.sources.find((source) => source.key === state.currentKey);
  const currentSourceName =
    currentSource?.kind === "liked" ? likedName : currentSource?.label;
  const doneCount = state.sources.filter((source) => source.status === "done").length;
  const requiresReconnect = error?.code === "reauth_required";
  const allSourcesDone =
    state.sources.length > 0 && state.sources.every((source) => source.status === "done");

  const weightFor = (expectedTotal: number | null) =>
    expectedTotal !== null ? Math.max(expectedTotal, 1) : 100;
  const totalUnits = state.sources.reduce(
    (sum, source) => sum + weightFor(source.expectedTotal),
    0,
  );
  const doneUnits = state.sources.reduce((sum, source) => {
    const weight = weightFor(source.expectedTotal);
    if (source.status === "done") return sum + weight;
    if (source.status === "scanning") return sum + Math.min(weight, source.processed);
    return sum;
  }, 0);
  const rawPercent = totalUnits > 0 ? Math.round((doneUnits / totalUnits) * 100) : 0;
  const percent = comparing || allSourcesDone ? 100 : Math.min(99, rawPercent);

  const statusLabel = useMemo(() => {
    if (error) return t.scanning.statusError;
    if (comparing) return t.scanning.statusComparing;
    if (currentSourceName) return t.scanning.statusReading(currentSourceName);
    return t.scanning.statusFinishing;
  }, [comparing, currentSourceName, error, t]);

  const noticeText = state.notice
    ? state.notice.kind === "rate_limited"
      ? t.scanning.noticeRateLimited(providerName, state.notice.seconds)
      : state.notice.seconds !== null
        ? t.scanning.noticeRetrying(providerName, state.notice.seconds)
        : t.scanning.noticeRetryingNow(providerName)
    : null;

  const readTotal = state.hasUnknownTotals
    ? t.scanning.itemsReadUnknown
    : state.totalExpectedKnown > 0
      ? t.scanning.itemsReadOf(formatNumber(state.totalExpectedKnown))
      : t.scanning.itemsRead;

  return (
    <div className="app-shell app-shell--scan">
      <header className="app-header">
        <div className="container app-header__inner">
          <Logo light />
          <div className="app-header__right">
            <LanguageSwitcher />
            <span className="app-header__step">{t.common.stepOf(3, 3)}</span>
          </div>
        </div>
      </header>

      <main className="container scanning">
        <div className="scan-card">
          <div className="scan-card__head">
            <div>
              <p className="eyebrow">{t.scanning.eyebrow(providerName, 2026)}</p>
              <h1>
                {error ? (
                  t.scanning.titleError
                ) : comparing ? (
                  <>
                    {t.scanning.titleComparingA} <em>{t.scanning.titleComparingEm}</em>
                  </>
                ) : (
                  <>
                    {t.scanning.titleCheckingA} <em>{t.scanning.titleCheckingEm}</em>
                  </>
                )}
              </h1>
              <p className="scan-card__status" aria-live="polite">
                {!error && !comparing ? <span className="spinner spinner--dark" aria-hidden="true" /> : null}
                {statusLabel}
              </p>
            </div>
            <div className="scan-meter" aria-label={t.scanning.percentAria(percent)} style={{ "--progress": percent } as CSSProperties}>
              <span className="scan-meter__num">{percent}%</span>
              <span className="scan-meter__label">
                {t.scanning.sourcesDone(doneCount, state.sources.length)}
              </span>
            </div>
          </div>

          <div
            className="progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label={t.scanning.progressAria}
          >
            <span style={{ width: `${percent}%` }} />
          </div>

          <div className="scan-totals">
            <div>
              <ScannedCount value={state.uniqueTracks} className="scan-totals__num" />
              <span>{t.scanning.uniqueSongsFound}</span>
            </div>
            <div>
              <ScannedCount value={state.totalProcessed} className="scan-totals__num" />
              <span>{readTotal}</span>
            </div>
            <div>
              <span className="scan-totals__num">{formatNumber(2000)}</span>
              <span>{t.scanning.listEntries}</span>
            </div>
          </div>

          {noticeText && !error ? (
            <div className="scan-notice" role="status">
              <Info size={16} aria-hidden="true" /> {noticeText}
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
                    ? t.scanning.errorReconnectTitle
                    : error.sourceLabel
                      ? t.scanning.errorSourceTitle(error.sourceLabel)
                      : t.scanning.errorGenericTitle}
                </strong>
                <p>{error.message}</p>
                <div className="scan-error__actions">
                  {requiresReconnect ? (
                    <button type="button" className="btn btn--primary btn--sm" onClick={onReconnect}>
                      <Unplug size={15} aria-hidden="true" /> {t.scanning.reconnect(providerName)}
                    </button>
                  ) : (
                    <button type="button" className="btn btn--primary btn--sm" onClick={onRetry}>
                      <RefreshCw size={15} aria-hidden="true" /> {t.common.tryAgain}
                    </button>
                  )}
                  <button type="button" className="btn btn--quiet btn--sm" onClick={onBack}>
                    <ArrowLeft size={15} aria-hidden="true" /> {t.scanning.backToSources}
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          <ul className="scan-sources" aria-label={t.scanning.sourcesAria}>
            {state.sources.map((source) => {
              const isCurrent = source.key === state.currentKey;
              const sourceName = source.kind === "liked" ? likedName : source.label;
              const statusText =
                source.status === "done"
                  ? t.scanning.sourceDone
                  : source.status === "scanning"
                    ? error
                      ? t.scanning.sourcePaused
                      : t.scanning.sourceScanning
                    : t.scanning.sourcePending;
              const shownCount = formatNumber(
                Math.min(source.processed, source.expectedTotal ?? source.processed),
              );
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
                    <strong>{sourceName}</strong>
                    <small>{statusText}</small>
                  </span>
                  <span className="scan-source__count">
                    {source.expectedTotal !== null
                      ? t.scanning.countOf(shownCount, formatNumber(source.expectedTotal))
                      : t.scanning.countRead(shownCount)}
                  </span>
                </li>
              );
            })}
          </ul>

          {!error ? (
            <div className="scan-card__foot">
              <p>
                <ShieldCheck size={16} aria-hidden="true" /> {t.scanning.foot}
              </p>
              {!comparing ? (
                <button type="button" className="text-btn" onClick={onCancel}>
                  {t.scanning.cancel}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
