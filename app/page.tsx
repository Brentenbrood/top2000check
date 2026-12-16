"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AppleAuthError,
  authorizeAppleMusic,
  clearStoredAppleToken,
  getStoredAppleToken,
  preloadAppleMusic,
} from "@/lib/client/apple";
import { ApiError, fetchProviderOverview } from "@/lib/client/api";
import { useI18n, type Messages } from "@/lib/i18n";
import { runMatcher } from "@/lib/client/match-runner";
import {
  createScanCheckpoint,
  progressFromCheckpoint,
  scanLibrary,
  ScanInterruptedError,
  type ScanCheckpoint,
  type ScanProgressState,
  type ScanSelection,
} from "@/lib/client/scan";
import type { PublicProviderConfig } from "@/lib/providers/config";
import type { ProviderOverview } from "@/lib/providers/types";
import type { AnalysisResult, ProviderId } from "@/lib/top2000/types";
import { ConnectionModal, type ConnectionStage } from "@/components/ConnectionModal";
import { Landing, type LandingNotice } from "@/components/Landing";
import { Logo } from "@/components/Logo";
import { PROVIDER_META } from "@/components/ProviderBits";
import { ResultsScreen } from "@/components/ResultsScreen";
import { ScanningScreen, type ScanErrorInfo } from "@/components/ScanningScreen";
import { SetupScreen, type ClientSession } from "@/components/SetupScreen";

type Phase = "loading" | "landing" | "setup" | "scanning" | "results";

interface ScanRuntime {
  progress: ScanProgressState;
  error: ScanErrorInfo | null;
  comparing: boolean;
}

interface ConnectionState {
  provider: ProviderId;
  stage: ConnectionStage;
}

interface CompletionData {
  ok?: boolean;
  provider?: string;
  accountName?: string;
  alreadyConnected?: boolean;
  error?: { code?: string; message?: string };
}

interface CompletionResult {
  ok: boolean;
  accountName?: string;
  error?: { code: string; message: string };
}

class ConnectError extends Error {}

function providerDisplayName(provider: string | null | undefined, t: Messages): string {
  if (provider === "demo") return t.providers.demo;
  if (provider === "spotify" || provider === "deezer" || provider === "apple") {
    return PROVIDER_META[provider].name;
  }
  return t.errors.genericProvider;
}

// StrictMode may run the mount effect twice in development; share the
// in-flight completion request so the one-time OAuth code is only exchanged once.
let pendingCompletion: {
  provider: "spotify" | "deezer";
  promise: Promise<CompletionResult>;
} | null = null;

async function performCompletion(provider: "spotify" | "deezer"): Promise<CompletionResult> {
  try {
    const response = await fetch(`/api/auth/${provider}/complete`, {
      method: "POST",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    const data = (await response.json().catch(() => null)) as CompletionData | null;
    if (!response.ok || !data?.ok) {
      return {
        ok: false,
        error: {
          code: data?.error?.code ?? "server_error",
          message:
            data?.error?.message ?? "We couldn't finish signing in. Please try again.",
        },
      };
    }
    return { ok: true, accountName: data.accountName };
  } catch {
    return {
      ok: false,
      error: {
        code: "network_error",
        message: "We couldn't reach the server to finish signing in. Please try again.",
      },
    };
  }
}

function requestCompletion(provider: "spotify" | "deezer"): Promise<CompletionResult> {
  if (pendingCompletion?.provider === provider) return pendingCompletion.promise;
  const promise = performCompletion(provider);
  pendingCompletion = { provider, promise };
  return promise;
}

/**
 * Resolves after the browser has had a chance to paint pending modal state.
 * The timeout fallback keeps navigation moving when rAF is throttled (for
 * example in a background tab).
 */
function waitForPaint(maxMs = 80): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve();
      return;
    }
    let settled = false;
    let timer: number | undefined;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (timer !== undefined) window.clearTimeout(timer);
      resolve();
    };
    if (document.visibilityState === "visible" && typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(() => window.requestAnimationFrame(finish));
      timer = window.setTimeout(finish, maxMs);
    } else {
      window.setTimeout(finish, 0);
    }
  });
}

function LoadingScreen() {
  const { t } = useI18n();
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <Logo />
      <span className="spinner spinner--dark" aria-hidden="true" />
      <p>{t.common.loading}</p>
    </div>
  );
}

export default function HomePage() {
  const [config, setConfig] = useState<PublicProviderConfig | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [session, setSession] = useState<ClientSession | null>(null);
  const [overview, setOverview] = useState<ProviderOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [notice, setNotice] = useState<LandingNotice | null>(null);
  const [connection, setConnectionState] = useState<ConnectionState | null>(null);
  const [scanRuntime, setScanRuntime] = useState<ScanRuntime | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const { t } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;

  const sessionGenerationRef = useRef(0);
  const scanControllerRef = useRef<AbortController | null>(null);
  const scanCheckpointRef = useRef<ScanCheckpoint | null>(null);
  const appleTokenRef = useRef<string | null>(null);
  const connectGuardRef = useRef(false);
  const connectionRef = useRef<ConnectionState | null>(null);

  function setConnection(next: ConnectionState | null): void {
    connectionRef.current = next;
    setConnectionState(next);
  }

  function closeConnection(): void {
    connectGuardRef.current = false;
    setConnection(null);
  }

  async function enterSession(clientSession: ClientSession): Promise<void> {
    const generation = ++sessionGenerationRef.current;
    scanControllerRef.current?.abort();
    scanControllerRef.current = null;

    setNotice(null);
    setSession(clientSession);
    setPhase("setup");
    setOverview(null);
    setOverviewError(null);
    setOverviewLoading(true);
    setAnalysis(null);
    setScanRuntime(null);
    window.scrollTo({ top: 0 });

    let appleToken: string | undefined;
    if (clientSession.provider === "apple") {
      appleToken = appleTokenRef.current ?? getStoredAppleToken() ?? undefined;
      appleTokenRef.current = appleToken ?? null;
    }

    try {
      const data = await fetchProviderOverview(clientSession.provider, appleToken);
      if (generation !== sessionGenerationRef.current) return;
      setOverview(data);
      setOverviewLoading(false);
      setSession((current) =>
        current &&
        current.provider === clientSession.provider &&
        (current.provider === "spotify" || current.provider === "deezer")
          ? { ...current, accountName: data.accountName }
          : current,
      );
    } catch (error) {
      if (generation !== sessionGenerationRef.current) return;
      setOverviewLoading(false);
      const copy = tRef.current;
      const providerName = providerDisplayName(clientSession.provider, copy);

      if (error instanceof ApiError && error.code === "reauth_required") {
        sessionGenerationRef.current += 1;
        if (clientSession.provider === "apple") {
          clearStoredAppleToken();
          appleTokenRef.current = null;
        } else {
          void fetch("/api/session", { method: "DELETE" }).catch(() => undefined);
        }
        setSession(null);
        setOverview(null);
        setPhase("landing");
        setNotice({
          tone: "error",
          message: copy.errors.overview(error.code, providerName),
        });
        return;
      }
      setOverviewError(
        copy.errors.overview(error instanceof ApiError ? error.code : "unknown", providerName),
      );
    }
  }

  async function disconnect(options?: { notice?: LandingNotice | null }): Promise<void> {
    const current = session;
    sessionGenerationRef.current += 1;
    scanControllerRef.current?.abort();
    scanControllerRef.current = null;
    scanCheckpointRef.current = null;

    if (current?.provider === "spotify" || current?.provider === "deezer") {
      try {
        await fetch("/api/session", { method: "DELETE" });
      } catch {
        // The local UI is cleared even if the network request fails.
      }
    }
    if (current?.provider === "apple" || appleTokenRef.current) {
      clearStoredAppleToken();
      appleTokenRef.current = null;
    }

    setSession(null);
    setOverview(null);
    setOverviewError(null);
    setOverviewLoading(false);
    setAnalysis(null);
    setScanRuntime(null);
    setPhase("landing");
    setNotice(options?.notice ?? null);
    window.scrollTo({ top: 0 });
  }

  async function handleConnect(provider: ProviderId): Promise<void> {
    if (connectGuardRef.current) return;
    setNotice(null);

    if (provider === "demo") {
      await enterSession({ provider: "demo", accountName: "" });
      return;
    }

    connectGuardRef.current = true;
    const copy = tRef.current;
    const providerName = providerDisplayName(provider, copy);

    if (provider === "spotify" || provider === "deezer") {
      // Paint the modal before any network or navigation work starts. Once
      // navigation begins the modal stays visible until the provider page commits.
      setConnection({ provider, stage: "preparing" });
      try {
        const authRequest = fetch(`/api/auth/${provider}?format=json`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        const [, response] = await Promise.all([waitForPaint(80), authRequest]);
        const data = (await response.json().catch(() => null)) as {
          authorizeUrl?: string;
          error?: { code?: string; message?: string };
        } | null;
        const authorizeUrl = typeof data?.authorizeUrl === "string" ? data.authorizeUrl : null;
        if (!response.ok || !authorizeUrl) {
          throw new ConnectError(
            data?.error?.code
              ? copy.errors.auth(data.error.code, providerName)
              : copy.errors.startConnect(providerName),
          );
        }
        let parsed: URL;
        try {
          parsed = new URL(authorizeUrl);
        } catch {
          throw new ConnectError(copy.errors.unexpectedUrl);
        }
        if (parsed.protocol !== "https:") throw new ConnectError(copy.errors.unexpectedUrl);

        setConnection({ provider, stage: "redirecting" });
        await waitForPaint(70);
        window.location.assign(parsed.toString());
      } catch (error) {
        closeConnection();
        setNotice({
          tone: "error",
          message:
            error instanceof ConnectError ? error.message : copy.errors.startConnect(providerName),
        });
      }
      return;
    }

    // Apple Music runs through MusicKit in this tab and a provider popup.
    setConnection({ provider: "apple", stage: "authorizing" });
    try {
      const token = await authorizeAppleMusic();
      appleTokenRef.current = token;
      setConnection({ provider: "apple", stage: "loading" });
      await enterSession({ provider: "apple", accountName: "" });
    } catch (error) {
      const failureCopy = tRef.current;
      setNotice({
        tone: "error",
        message:
          error instanceof AppleAuthError
            ? failureCopy.errors.apple(error.code)
            : failureCopy.errors.apple("failed"),
      });
    } finally {
      closeConnection();
    }
  }

  function startScan(selections: ScanSelection[], options?: { resume?: boolean }): void {
    if (!session || selections.length === 0) return;
    const clientSession = session;
    const resumeCheckpoint = options?.resume ? scanCheckpointRef.current : null;
    if (resumeCheckpoint && resumeCheckpoint.provider !== clientSession.provider) return;
    const checkpoint =
      resumeCheckpoint ?? createScanCheckpoint(clientSession.provider, selections);
    scanCheckpointRef.current = checkpoint;

    const controller = new AbortController();
    scanControllerRef.current?.abort();
    scanControllerRef.current = controller;

    setAnalysis(null);
    setScanRuntime({ progress: progressFromCheckpoint(checkpoint), error: null, comparing: false });
    setPhase("scanning");
    window.scrollTo({ top: 0 });

    const appleToken =
      clientSession.provider === "apple"
        ? appleTokenRef.current ?? getStoredAppleToken() ?? undefined
        : undefined;

    void (async () => {
      try {
        const { tracks } = await scanLibrary({
          provider: clientSession.provider,
          appleToken,
          signal: controller.signal,
          checkpoint,
          callbacks: {
            onProgress: (progress) => {
              if (scanControllerRef.current !== controller || controller.signal.aborted) return;
              setScanRuntime((previous) =>
                previous ? { ...previous, progress, error: null } : previous,
              );
            },
            onNotice: () => undefined,
          },
        });
        if (scanControllerRef.current !== controller || controller.signal.aborted) return;

        setScanRuntime((previous) =>
          previous ? { ...previous, comparing: true, error: null } : previous,
        );
        await waitForPaint(50);
        if (scanControllerRef.current !== controller || controller.signal.aborted) return;

        // Matching runs in a Web Worker, so large libraries don't freeze the page.
        const result = await runMatcher(tracks, controller.signal);
        if (scanControllerRef.current !== controller || controller.signal.aborted) return;

        scanControllerRef.current = null;
        scanCheckpointRef.current = null;
        setAnalysis(result);
        setScanRuntime(null);
        setPhase("results");
        window.scrollTo({ top: 0 });
      } catch (error) {
        if (
          scanControllerRef.current !== controller ||
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }
        const interrupted = error instanceof ScanInterruptedError ? error : null;
        const failureCopy = tRef.current;
        const providerName = providerDisplayName(clientSession.provider, failureCopy);
        setScanRuntime((previous) => {
          if (!previous) return previous;
          const currentSource = previous.progress.sources.find(
            (source) => source.key === previous.progress.currentKey,
          );
          const errorCode = interrupted?.code ?? "upstream_error";
          return {
            ...previous,
            comparing: false,
            error: {
              code: errorCode,
              message: failureCopy.errors.scan(errorCode, providerName),
              sourceLabel: interrupted?.sourceLabel ?? currentSource?.label ?? null,
            },
          };
        });
      }
    })();
  }

  function cancelScan(): void {
    scanControllerRef.current?.abort();
    scanControllerRef.current = null;
    scanCheckpointRef.current = null;
    setScanRuntime(null);
    setPhase("setup");
    window.scrollTo({ top: 0 });
  }

  function retryScan(): void {
    const checkpoint = scanCheckpointRef.current;
    if (checkpoint) startScan(checkpoint.sources, { resume: true });
  }

  function changeSources(): void {
    scanControllerRef.current?.abort();
    scanControllerRef.current = null;
    scanCheckpointRef.current = null;
    setScanRuntime(null);
    setAnalysis(null);
    setPhase("setup");
    window.scrollTo({ top: 0 });
  }

  function retryOverview(): void {
    if (session) void enterSession(session);
  }

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const params = new URLSearchParams(window.location.search);
      const authError = params.get("authError");
      const connected = params.get("connected");
      const errorProvider = params.get("provider");
      const finishingRaw = params.get("auth") === "finishing" ? params.get("provider") : null;
      const finishingProvider =
        finishingRaw === "spotify" || finishingRaw === "deezer" ? finishingRaw : null;
      const shouldCleanUrl =
        params.has("auth") || authError !== null || connected !== null || params.has("provider");

      if (finishingProvider) {
        connectGuardRef.current = true;
        setConnection({ provider: finishingProvider, stage: "finishing" });
      }

      const [loadedConfig, sessionData, completion] = await Promise.all([
        fetch("/api/providers", { cache: "no-store" })
          .then(async (response) =>
            response.ok ? ((await response.json()) as PublicProviderConfig) : null,
          )
          .catch(() => null),
        fetch("/api/session", { cache: "no-store" })
          .then(async (response) =>
            response.ok
              ? ((await response.json()) as {
                  connected?: boolean;
                  provider?: string;
                  accountName?: string;
                })
              : null,
          )
          .catch(() => null),
        finishingProvider ? requestCompletion(finishingProvider) : Promise.resolve(null),
      ]);

      if (cancelled) return;
      // Clean the one-time OAuth parameters only after both StrictMode mount
      // attempts have had a chance to read them.
      if (shouldCleanUrl) window.history.replaceState({}, "", window.location.pathname);

      const copy = tRef.current;
      setConfig(loadedConfig);
      if (loadedConfig?.providers.apple) preloadAppleMusic();

      if (finishingProvider) {
        if (!completion || !completion.ok) {
          closeConnection();
          setNotice({
            tone: "error",
            message: completion?.error?.code
              ? copy.errors.auth(
                  completion.error.code,
                  providerDisplayName(finishingProvider, copy),
                )
              : copy.errors.completionFailed,
          });
          setPhase("landing");
          return;
        }
        setConnection({ provider: finishingProvider, stage: "loading" });
        await enterSession({
          provider: finishingProvider,
          accountName: completion.accountName ?? "",
        });
        if (cancelled) return;
        closeConnection();
        return;
      }

      let cookieSession: { provider: "spotify" | "deezer"; accountName: string } | null = null;
      if (
        sessionData?.connected &&
        (sessionData.provider === "spotify" || sessionData.provider === "deezer")
      ) {
        cookieSession = {
          provider: sessionData.provider,
          accountName: sessionData.accountName ?? providerDisplayName(sessionData.provider, copy),
        };
      }

      if (authError) {
        setNotice({
          tone: "error",
          message: copy.errors.auth(authError, providerDisplayName(errorProvider, copy)),
        });
      } else if (connected === "spotify" || connected === "deezer") {
        if (!cookieSession) {
          setNotice({ tone: "error", message: copy.errors.sessionMissing });
        }
      }

      if (cookieSession) {
        void enterSession(cookieSession);
        return;
      }

      if (loadedConfig?.providers.apple) {
        const storedToken = getStoredAppleToken();
        if (storedToken) {
          appleTokenRef.current = storedToken;
          void enterSession({ provider: "apple", accountName: "" });
          return;
        }
      }

      setPhase("landing");
    })();

    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      // Returning with the browser Back button can restore this page from the
      // back/forward cache with the redirect modal still open. Reset it.
      if (connectionRef.current) {
        closeConnection();
        setNotice({ tone: "info", message: tRef.current.errors.signInCancelled });
      }
    };
    window.addEventListener("pageshow", onPageShow);

    return () => {
      cancelled = true;
      window.removeEventListener("pageshow", onPageShow);
      scanControllerRef.current?.abort();
    };
    // Intentionally runs once on mount; helper functions only read refs/setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  let screen: ReactNode;
  if (phase === "loading") {
    screen = <LoadingScreen />;
  } else if (phase === "landing" || !session) {
    screen = (
      <Landing
        config={config}
        notice={notice}
        connectingProvider={connection?.provider ?? null}
        onConnect={(provider) => void handleConnect(provider)}
        onDismissNotice={() => setNotice(null)}
      />
    );
  } else if (phase === "setup") {
    screen = (
      <SetupScreen
        session={session}
        overview={overview}
        loading={overviewLoading}
        error={overviewError}
        onRetry={retryOverview}
        onDisconnect={() => void disconnect()}
        onStart={startScan}
      />
    );
  } else if (phase === "scanning" && scanRuntime) {
    screen = (
      <ScanningScreen
        session={session}
        state={scanRuntime.progress}
        error={scanRuntime.error}
        comparing={scanRuntime.comparing}
        onCancel={cancelScan}
        onRetry={retryScan}
        onBack={cancelScan}
        onReconnect={() =>
          void disconnect({
            notice: {
              tone: "info",
              message: t.errors.reconnectNotice,
            },
          })
        }
      />
    );
  } else if (phase === "results" && analysis) {
    screen = (
      <ResultsScreen
        session={session}
        analysis={analysis}
        onNewScan={changeSources}
        onDisconnect={() => void disconnect()}
      />
    );
  } else {
    screen = <LoadingScreen />;
  }

  return (
    <>
      <div className="app-viewport" inert={connection !== null ? true : undefined}>
        {screen}
      </div>
      {connection ? (
        <ConnectionModal provider={connection.provider} stage={connection.stage} />
      ) : null}
    </>
  );
}
