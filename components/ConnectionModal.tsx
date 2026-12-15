"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ProviderId } from "@/lib/top2000/types";
import { PROVIDER_META, ProviderGlyph } from "./ProviderBits";
import { RibbonBackdrop } from "./RibbonBackdrop";

export type ConnectionStage =
  | "preparing"
  | "redirecting"
  | "authorizing"
  | "finishing"
  | "loading";

export interface ConnectionCopy {
  title: string;
  detail: string;
}

export function connectionCopy(provider: ProviderId, stage: ConnectionStage): ConnectionCopy {
  const name = PROVIDER_META[provider].name;

  if (provider === "apple") {
    if (stage === "loading") {
      return {
        title: "Loading your Apple Music library…",
        detail: "Reading your Library Songs and editable playlists.",
      };
    }
    return {
      title: "Opening Apple Music…",
      detail: "Use the Apple sign-in window to continue. Keep this tab open.",
    };
  }

  if (provider === "demo") {
    return {
      title: "Opening the demo library…",
      detail: "Preparing the sample songs and playlists.",
    };
  }

  switch (stage) {
    case "finishing":
      return {
        title: "Finishing sign-in…",
        detail: `Securing your ${name} session and loading your account.`,
      };
    case "loading":
      return {
        title: `Loading your ${name} library…`,
        detail: "Reading your saved songs and playlists.",
      };
    case "redirecting":
      return {
        title: `Taking you to ${name}…`,
        detail: `Sign in on ${name}'s secure page. You'll return here automatically.`,
      };
    default:
      return {
        title: `Connecting to ${name}…`,
        detail: "Preparing a secure sign-in session. This can take a few seconds.",
      };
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
  const [mounted, setMounted] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<Element | null>(null);
  const titleId = useId();
  const detailId = useId();
  const copy = connectionCopy(provider, stage);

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
          <p className="eyebrow">Secure sign-in · {PROVIDER_META[provider].name}</p>
          <h2 id={titleId}>{copy.title}</h2>
          <p id={detailId} className="connection-modal__detail">
            {copy.detail}
          </p>

          <div className="connection-modal__bar" aria-hidden="true">
            <span />
          </div>

          <div className="connection-modal__status">
            <span className="spinner spinner--dark" aria-hidden="true" />
            <span role="status" aria-live="polite">{copy.title}</span>
            <small>Keep this tab open</small>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
