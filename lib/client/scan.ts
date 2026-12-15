import type { SourcedTrack } from "@/lib/top2000/types";
import { ApiError, fetchTrackPage } from "./api";
import type { ProviderId } from "@/lib/top2000/types";

export interface ScanSelection {
  key: string;
  kind: "liked" | "playlist";
  playlistId?: string;
  label: string;
  expectedTotal: number | null;
}

export interface ScanSourceState extends ScanSelection {
  status: "pending" | "scanning" | "done";
  processed: number;
}

export interface ScanProgressState {
  sources: ScanSourceState[];
  currentKey: string | null;
  totalProcessed: number;
  totalExpectedKnown: number;
  hasUnknownTotals: boolean;
  uniqueTracks: number;
  notice: string | null;
}

export interface ScanSourceCheckpoint extends ScanSourceState {
  /** Offset of the next page to request for this source. */
  offset: number;
}

/**
 * Mutable resumable scan state. It lives in a client ref for the duration of a
 * scan, so retrying after an error continues from the failed source/page
 * instead of rereading sources that already completed.
 */
export interface ScanCheckpoint {
  provider: ProviderId;
  sources: ScanSourceCheckpoint[];
  tracks: SourcedTrack[];
  totalProcessed: number;
}

export interface ScanCallbacks {
  onProgress: (state: ScanProgressState) => void;
  onNotice: (notice: string | null) => void;
}

export class ScanInterruptedError extends Error {
  readonly code: string;
  readonly retryAfter?: number;
  readonly sourceLabel: string | null;
  readonly checkpoint: ScanCheckpoint;

  constructor(
    cause: { code: string; message: string; retryAfter?: number },
    sourceLabel: string | null,
    checkpoint: ScanCheckpoint,
  ) {
    super(cause.message);
    this.name = "ScanInterruptedError";
    this.code = cause.code;
    this.retryAfter = cause.retryAfter;
    this.sourceLabel = sourceLabel;
    this.checkpoint = checkpoint;
  }
}

export function createScanCheckpoint(
  provider: ProviderId,
  selections: ScanSelection[],
): ScanCheckpoint {
  return {
    provider,
    sources: selections.map((selection) => ({
      ...selection,
      status: "pending",
      processed: 0,
      offset: 0,
    })),
    tracks: [],
    totalProcessed: 0,
  };
}

export function progressFromCheckpoint(checkpoint: ScanCheckpoint): ScanProgressState {
  const sources: ScanSourceState[] = checkpoint.sources.map((source) => ({
    key: source.key,
    kind: source.kind,
    ...(source.playlistId ? { playlistId: source.playlistId } : {}),
    label: source.label,
    expectedTotal: source.expectedTotal,
    status: source.status,
    processed: source.processed,
  }));
  return {
    sources,
    currentKey: checkpoint.sources.find((source) => source.status === "scanning")?.key ?? null,
    totalProcessed: checkpoint.totalProcessed,
    totalExpectedKnown: sources.reduce(
      (sum, source) => sum + (typeof source.expectedTotal === "number" ? source.expectedTotal : 0),
      0,
    ),
    hasUnknownTotals: sources.some((source) => source.expectedTotal === null),
    uniqueTracks: checkpoint.tracks.length,
    notice: null,
  };
}

function abortError(): DOMException {
  return new DOMException("Scan cancelled", "AbortError");
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(abortError());
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(abortError());
    }
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

const PROVIDER_NAMES: Record<ProviderId, string> = {
  spotify: "Spotify",
  deezer: "Deezer",
  apple: "Apple Music",
  demo: "the demo service",
};

async function fetchPageWithRetry(args: {
  provider: ProviderId;
  source: ScanSourceState;
  offset: number;
  appleToken: string | undefined;
  signal: AbortSignal;
  setNotice: (notice: string | null) => void;
  maxTransientRetries: number;
  retryBaseDelayMs: number;
}): Promise<Awaited<ReturnType<typeof fetchTrackPage>>> {
  const {
    provider,
    source,
    offset,
    appleToken,
    signal,
    setNotice,
    maxTransientRetries,
    retryBaseDelayMs,
  } = args;
  const providerName = PROVIDER_NAMES[provider];
  const maxRateLimitRetries = 4;
  let rateLimitRetries = 0;
  let transientRetries = 0;

  for (;;) {
    try {
      const page = await fetchTrackPage(
        provider,
        { kind: source.kind, playlistId: source.playlistId },
        offset,
        appleToken,
        signal,
      );
      setNotice(null);
      return page;
    } catch (error) {
      if (signal.aborted) throw abortError();

      if (
        error instanceof ApiError &&
        error.code === "rate_limited" &&
        rateLimitRetries < maxRateLimitRetries
      ) {
        rateLimitRetries += 1;
        const seconds = Math.min(30, Math.max(1, error.retryAfter ?? 2));
        setNotice(`${providerName} is limiting requests. Retrying in ${seconds}s…`);
        await sleep(seconds * 1000, signal);
        continue;
      }

      const transient =
        error instanceof ApiError &&
        (error.code === "network_error" || error.code === "upstream_error");
      if (transient && transientRetries < maxTransientRetries) {
        const delayMs = retryBaseDelayMs * 2 ** transientRetries;
        transientRetries += 1;
        if (delayMs > 0) {
          const seconds = Math.max(1, Math.round(delayMs / 1000));
          setNotice(`${providerName} had a temporary hiccup. Retrying in ${seconds}s…`);
          await sleep(delayMs, signal);
        } else {
          setNotice(`${providerName} had a temporary hiccup. Retrying…`);
          await Promise.resolve();
        }
        continue;
      }

      setNotice(null);
      throw error;
    }
  }
}

/**
 * Scans the selected library sources page by page, deduplicating tracks that
 * appear in several sources while remembering every source they belong to.
 *
 * Transient failures (network errors / upstream 5xx) are retried automatically.
 * If the scan still cannot continue, a ScanInterruptedError carries the
 * checkpoint so a later call can resume at the failed page.
 */
export async function scanLibrary(args: {
  provider: ProviderId;
  appleToken?: string;
  signal: AbortSignal;
  callbacks: ScanCallbacks;
  checkpoint: ScanCheckpoint;
  maxTransientRetries?: number;
  retryBaseDelayMs?: number;
}): Promise<{ tracks: SourcedTrack[]; checkpoint: ScanCheckpoint }> {
  const {
    provider,
    appleToken,
    signal,
    callbacks,
    checkpoint,
    maxTransientRetries = 2,
    retryBaseDelayMs = 1000,
  } = args;

  if (checkpoint.provider !== provider) {
    throw new Error("Scan checkpoint does not match the selected provider.");
  }

  const sources = checkpoint.sources;
  const trackMap = new Map<string, SourcedTrack>(
    checkpoint.tracks.map((track) => [track.id, track]),
  );
  let totalProcessed = checkpoint.totalProcessed;
  let currentKey =
    sources.find((source) => source.status === "scanning")?.key ?? null;
  let notice: string | null = null;

  const totalExpectedKnown = sources.reduce(
    (sum, source) => sum + (typeof source.expectedTotal === "number" ? source.expectedTotal : 0),
    0,
  );
  const hasUnknownTotals = sources.some(
    (source) => source.expectedTotal === null || source.expectedTotal === undefined,
  );

  const emit = () => {
    callbacks.onProgress({
      sources: sources.map((source) => ({
        key: source.key,
        kind: source.kind,
        ...(source.playlistId ? { playlistId: source.playlistId } : {}),
        label: source.label,
        expectedTotal: source.expectedTotal,
        status: source.status,
        processed: source.processed,
      })),
      currentKey,
      totalProcessed,
      totalExpectedKnown,
      hasUnknownTotals,
      uniqueTracks: trackMap.size,
      notice,
    });
  };

  const setNotice = (value: string | null) => {
    notice = value;
    callbacks.onNotice(value);
    emit();
  };

  emit();

  try {
    for (const source of sources) {
      if (source.status === "done") continue;
      if (signal.aborted) throw abortError();

      currentKey = source.key;
      source.status = "scanning";
      emit();

      let offset = source.offset;
      for (let pageNumber = 0; pageNumber < 2000; pageNumber += 1) {
        if (signal.aborted) throw abortError();
        const page = await fetchPageWithRetry({
          provider,
          source,
          offset,
          appleToken,
          signal,
          setNotice,
          maxTransientRetries,
          retryBaseDelayMs,
        });

        const sourceRef =
          source.kind === "liked"
            ? ({ kind: "liked" } as const)
            : ({
                kind: "playlist",
                id: source.playlistId ?? "",
                name: source.label,
              } as const);

        for (const track of page.tracks) {
          if (!track.id || !track.title || !track.artist) continue;
          const existing = trackMap.get(track.id);
          if (existing) {
            const alreadyHasSource = existing.sources.some((entry) =>
              sourceRef.kind === "liked"
                ? entry.kind === "liked"
                : entry.kind === "playlist" && entry.id === sourceRef.id,
            );
            if (!alreadyHasSource) existing.sources.push(sourceRef);
          } else {
            trackMap.set(track.id, { ...track, sources: [sourceRef] });
          }
        }

        const consumed = page.processed ?? page.tracks.length;
        totalProcessed += consumed;
        checkpoint.totalProcessed = totalProcessed;
        source.processed += consumed;
        checkpoint.tracks = [...trackMap.values()];
        emit();

        if (page.nextOffset === null || page.nextOffset <= offset) break;
        offset = page.nextOffset;
        source.offset = offset;
      }

      source.status = "done";
      source.offset = 0;
      currentKey = null;
      emit();
    }

    setNotice(null);
    return { tracks: [...trackMap.values()], checkpoint };
  } catch (error) {
    if (
      signal.aborted ||
      (error instanceof DOMException && error.name === "AbortError")
    ) {
      throw error;
    }
    if (error instanceof ScanInterruptedError) throw error;

    const info = error instanceof ApiError ? error : null;
    const currentSource = sources.find((source) => source.key === currentKey) ?? null;
    throw new ScanInterruptedError(
      {
        code: info?.code ?? "upstream_error",
        message:
          error instanceof Error && error.message
            ? error.message
            : "Something interrupted the scan. Please try again.",
        ...(info?.retryAfter !== undefined ? { retryAfter: info.retryAfter } : {}),
      },
      currentSource?.label ?? null,
      checkpoint,
    );
  }
}
