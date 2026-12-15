"use client";

import { useEffect, useRef, useState } from "react";
import datasetJson from "@/data/top2000/2026.json";
import {
  clearStoredAppleToken,
  authorizeAppleMusic,
  getStoredAppleToken,
  preloadAppleMusic,
} from "@/lib/client/apple";
import { ApiError, fetchProviderOverview } from "@/lib/client/api";
import {
  scanLibrary,
  type ScanSelection,
  type ScanProgressState,
} from "@/lib/client/scan";
import type { PublicProviderConfig } from "@/lib/providers/config";
import type { ProviderOverview } from "@/lib/providers/types";
import { analyzeLibrary } from "@/lib/top2000/match";
import type {
  AnalysisResult,
  ProviderId,
  SourcedTrack,
  Top2000Dataset,
} from "@/lib/top2000/types";
import { Landing, type LandingNotice } from "@/components/Landing";
import { Logo } from "@/components/Logo";
import { ResultsScreen } from "@/components/ResultsScreen";
import { ScanningScreen, type ScanErrorInfo } from "@/components/ScanningScreen";
import { SetupScreen, type ClientSession } from "@/components/SetupScreen";

const dataset = datasetJson as Top2000Dataset;

type Phase = "loading" | "landing" | "setup" | "scanning" | "results";

interface ScanRuntime {
  progress: ScanProgressState;
  error: ScanErrorInfo | null;
  comparing: boolean;
}

const PROVIDER_LABEL_FOR_ERROR: Record<string, string> = {
  spotify: "Spotify",
  deezer: "Deezer",
  apple: "Apple Music",
  demo: "Demo library",
};

function authErrorMessage(code: string, provider: string | null): string {
  const providerLabel = provider ? PROVIDER_LABEL_FOR_ERROR[provider] ?? "that service" : "your service";
  switch (code) {
    case "access_denied":
      return "Sign-in was cancelled. Nothing from your library was read.";
    case "not_configured":
      return `${providerLabel} isn't configured on this deployment yet. Add its credentials to enable it, or explore the demo library.`;
    case "invalid_state":
    case "missing_code":
      return "That sign-in link expired or couldn't be verified. Please try connecting again.";
    case "reauth_required":
    case "forbidden":
      return `We couldn't finish signing in with ${providerLabel}. Please try again.`;
    case "network_error":
    case "upstream_error":
      return `We couldn't reach ${providerLabel} to finish signing in. Please try again in a moment.`;
    default:
      return "Sign-in didn't complete. Please try again.";
  }
}

function initialProgress(selections: ScanSelection[]): ScanProgressState {
  return {
    sources: selections.map((selection) => ({
      ...selection,
      status: "pending",
      processed: 0,
    })),
    currentKey: null,
    totalProcessed: 0,
    totalExpectedKnown: selections.reduce(
      (sum, source) => sum + (typeof source.expectedTotal === "number" ? source.expectedTotal : 0),
      0,
    ),
    hasUnknownTotals: selections.some((source) => source.expectedTotal === null),
    uniqueTracks: 0,
    notice: null,
  };
}

function LoadingScreen() {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <Logo />
      <span className="spinner spinner--dark" aria-hidden="true" />
      <p>Warming up the countdown…</p>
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
  const [connectingProvider, setConnectingProvider] = useState<ProviderId | null>(null);
  const [scanRuntime, setScanRuntime] = useState<ScanRuntime | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);

  const sessionGenerationRef = useRef(0);
  const scanControllerRef = useRef<AbortController | null>(null);
  const scanSelectionsRef = useRef<ScanSelection[] | null>(null);
  const appleTokenRef = useRef<string | null>(null);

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
        current && current.provider === clientSession.provider
          ? { ...current, accountName: data.accountName }
          : current,
      );
    } catch (error) {
      if (generation !== sessionGenerationRef.current) return;
      setOverviewLoading(false);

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
        setNotice({ tone: "error", message: error.message });
        return;
      }
      setOverviewError(
        error instanceof Error ? error.message : "We couldn't load your library. Please try again.",
      );
    }
  }

  async function disconnect(options?: { notice?: LandingNotice | null }): Promise<void> {
    const current = session;
    sessionGenerationRef.current += 1;
    scanControllerRef.current?.abort();
    scanControllerRef.current = null;
    scanSelectionsRef.current = null;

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
    setScanSelectionsRefNull();
    setPhase("landing");
    setNotice(options?.notice ?? null);
    window.scrollTo({ top: 0 });
  }

  function setScanSelectionsRefNull() {
    scanSelectionsRef.current = null;
  }

  async function handleConnect(provider: ProviderId): Promise<void> {
    if (provider === "spotify" || provider === "deezer") {
      setConnectingProvider(provider);
      setNotice(null);
      window.location.href = `/api/auth/${provider}`;
      return;
    }
    if (provider === "demo") {
      await enterSession({ provider: "demo", accountName: "Demo listener" });
      return;
    }

    setConnectingProvider("apple");
    setNotice(null);
    try {
      const token = await authorizeAppleMusic();
      appleTokenRef.current = token;
      await enterSession({ provider: "apple", accountName: "Apple Music listener" });
    } catch (error) {
      setNotice({
        tone: "error",
        message:
          error instanceof Error
            ? error.message
            : "Apple Music sign-in could not be completed. Please try again.",
      });
    } finally {
      setConnectingProvider(null);
    }
  }

  function startScan(selections: ScanSelection[]): void {
    if (!session || selections.length === 0) return;
    const clientSession = session;
    const controller = new AbortController();
    scanControllerRef.current?.abort();
    scanControllerRef.current = controller;
    scanSelectionsRef.current = selections;

    setAnalysis(null);
    setScanRuntime({ progress: initialProgress(selections), error: null, comparing: false });
    setPhase("scanning");
    window.scrollTo({ top: 0 });

    const appleToken =
      clientSession.provider === "apple"
        ? appleTokenRef.current ?? getStoredAppleToken() ?? undefined
        : undefined;

    void (async () => {
      try {
        const tracks: SourcedTrack[] = await scanLibrary({
          provider: clientSession.provider,
          selections,
          appleToken,
          signal: controller.signal,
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
        // Let the comparing state paint before running the synchronous matcher.
        await new Promise((resolve) => setTimeout(resolve, 90));
        if (scanControllerRef.current !== controller || controller.signal.aborted) return;

        const result = analyzeLibrary(tracks, dataset);
        if (scanControllerRef.current !== controller || controller.signal.aborted) return;

        scanControllerRef.current = null;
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
        const info = error instanceof ApiError ? error : null;
        setScanRuntime((previous) => {
          if (!previous) return previous;
          const currentSource = previous.progress.sources.find(
            (source) => source.key === previous.progress.currentKey,
          );
          return {
            ...previous,
            comparing: false,
            error: {
              code: info?.code ?? "upstream_error",
              message:
                error instanceof Error && error.message
                  ? error.message
                  : "Something interrupted the scan. Please try again.",
              sourceLabel: currentSource?.label ?? null,
            },
          };
        });
      }
    })();
  }

  function cancelScan(): void {
    scanControllerRef.current?.abort();
    scanControllerRef.current = null;
    setScanRuntime(null);
    setPhase("setup");
    window.scrollTo({ top: 0 });
  }

  function retryScan(): void {
    const selections = scanSelectionsRef.current;
    if (selections) startScan(selections);
  }

  function changeSources(): void {
    scanControllerRef.current?.abort();
    scanControllerRef.current = null;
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
      if (authError || connected) {
        window.history.replaceState({}, "", window.location.pathname);
      }

      let loadedConfig: PublicProviderConfig | null = null;
      let cookieSession: { provider: "spotify" | "deezer"; accountName: string } | null = null;

      try {
        const [configResponse, sessionResponse] = await Promise.all([
          fetch("/api/providers", { cache: "no-store" }),
          fetch("/api/session", { cache: "no-store" }),
        ]);
        if (configResponse.ok) loadedConfig = (await configResponse.json()) as PublicProviderConfig;
        if (sessionResponse.ok) {
          const sessionData = (await sessionResponse.json()) as {
            connected?: boolean;
            provider?: string;
            accountName?: string;
          };
          if (
            sessionData.connected &&
            (sessionData.provider === "spotify" || sessionData.provider === "deezer")
          ) {
            cookieSession = {
              provider: sessionData.provider,
              accountName: sessionData.accountName ?? "Listener",
            };
          }
        }
      } catch {
        // The app still works in demo mode when config/session lookup fails.
      }
      if (cancelled) return;
      setConfig(loadedConfig);

      if (loadedConfig?.providers.apple) preloadAppleMusic();

      if (authError) {
        setNotice({ tone: "error", message: authErrorMessage(authError, errorProvider) });
      } else if (connected === "spotify" || connected === "deezer") {
        if (!cookieSession) {
          setNotice({
            tone: "error",
            message:
              "Sign-in finished, but we couldn't find your session. Make sure cookies are enabled (and HTTPS is used in production), then try connecting again.",
          });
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
          void enterSession({ provider: "apple", accountName: "Apple Music listener" });
          return;
        }
      }

      setPhase("landing");
    })();

    return () => {
      cancelled = true;
      scanControllerRef.current?.abort();
    };
    // Intentionally runs once on mount; enterSession reads refs/setters only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === "loading") return <LoadingScreen />;

  if (phase === "landing" || !session) {
    return (
      <Landing
        config={config}
        notice={notice}
        connectingProvider={connectingProvider}
        onConnect={(provider) => void handleConnect(provider)}
        onDismissNotice={() => setNotice(null)}
      />
    );
  }

  if (phase === "setup") {
    return (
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
  }

  if (phase === "scanning" && scanRuntime) {
    return (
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
              message: "Your session expired. Reconnect below to run the check again.",
            },
          })
        }
      />
    );
  }

  if (phase === "results" && analysis) {
    return (
      <ResultsScreen
        session={session}
        analysis={analysis}
        onNewScan={changeSources}
        onDisconnect={() => void disconnect()}
      />
    );
  }

  return <LoadingScreen />;
}
