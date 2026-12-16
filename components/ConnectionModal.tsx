"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n, type Messages } from "@/lib/i18n";
import type { ProviderId } from "@/lib/top2000/types";
import { PROVIDER_META, ProviderGlyph } from "./ProviderBits";
import { RibbonBackdrop } from "./RibbonBackdrop";

export type ConnectionStage =
  | "preparing"
  | "redirecting"
  | "authorizing"
  | "finishing"
  | "loading";

function connectionCopy(
  provider: ProviderId,
  stage: ConnectionStage,
  t: Messages,
): { title: string; detail: string } {
  if (provider === "apple") {
    return stage === "loading"
      ? { title: t.connection.appleLoading, detail: t.connection.appleLoadingDetail }
      : { title: t.connection.appleOpening, detail: t.connection.appleOpeningDetail };
  }
  if (provider === "demo") {
    return { title: t.connection.demoTitle, detail: t.connection.demoDetail };
  }

  const name = PROVIDER_META[provider].name;
  switch (stage) {
    case "finishing":
      return { title: t.connection.finishing, detail: t.connection.finishingDetail(name) };
    case "loading":
      return { title: t.connection.loading(name), detail: t.connection.loadingDetail };
    case "redirecting":
      return { title: t.connection.redirecting(name), detail: t.connection.redirectingDetail(name) };
    default:
      return { title: t.connection.preparing(name), detail: t.connection.preparingDetail };
  }
}

/**
 * Blocking, accessible progress dialog shown while an OAuth flow starts,
 * waits for a provider popup, or finishes exchanging an authorization code.
 */
export function ConnectionModal({
  provider,
  stage,
}: {
  provider: ProviderId;
  stage: ConnectionStage;
}) {
  const { t } = useI18n();
  const [mounted, setMounted] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<Element | null>(null);
  const titleId = useId();
  const detailId = useId();
  const copy = connectionCopy(provider, stage, t);
  const providerName = provider === "demo" ? t.providers.demo : PROVIDER_META[provider].name;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    previousFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus({ preventScroll: true });

    const keepFocusInside = (event: KeyboardEvent) => {
      if (event.key === "Tab") {
        event.preventDefault();
        dialogRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("keydown", keepFocusInside);

    return () => {
      document.removeEventListener("keydown", keepFocusInside);
      document.body.style.overflow = previousOverflow;
      const previous = previousFocusRef.current;
      if (previous instanceof HTMLElement && document.contains(previous)) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [mounted]);

  if (!mounted) return null;

  return createPortal(
    <div className="connection-modal">
      <div
        ref={dialogRef}
        className="connection-modal__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={detailId}
        aria-busy="true"
        tabIndex={-1}
      >
        <div className="connection-modal__art" aria-hidden="true">
          <RibbonBackdrop variant="aside" />
          <span className={`connection-modal__icon connection-modal__icon--${provider}`}>
            <ProviderGlyph provider={provider} size={34} />
          </span>
          <span className="connection-modal__rings" />
        </div>

        <div className="connection-modal__body">
          <p className="eyebrow">{t.connection.eyebrow(providerName)}</p>
          <h2 id={titleId}>{copy.title}</h2>
          <p id={detailId} className="connection-modal__detail">
            {copy.detail}
          </p>

          <div className="connection-modal__bar" aria-hidden="true">
            <span />
          </div>

          <div className="connection-modal__status">
            <span className="spinner spinner--dark" aria-hidden="true" />
            <span role="status" aria-live="polite">
              {copy.title}
            </span>
            <small>{t.connection.keepOpen}</small>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
