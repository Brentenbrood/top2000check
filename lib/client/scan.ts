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

export interface ScanCallbacks {
  onProgress: (state: ScanProgressState) => void;
  onNotice: (notice: string | null) => void;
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

async function fetchPageWithRetry(
  provider: ProviderId,
  source: ScanSelection,
  offset: number,
  appleToken: string | undefined,
  signal: AbortSignal,
  onNotice: (notice: string | null) => void,
): Promise<Awaited<ReturnType<typeof fetchTrackPage>>> {
  const maxRetries = 4;
  for (let attempt = 0; ; attempt += 1) {
    try {
      const page = await fetchTrackPage(
        provider,
        { kind: source.kind, playlistId: source.playlistId },
        offset,
        appleToken,
        signal,
      );
      onNotice(null);
      return page;
    } catch (error) {
      if (signal.aborted) throw abortError();
      if (
        error instanceof ApiError &&
        error.code === "rate_limited" &&
        attempt < maxRetries
      ) {
        const seconds = Math.min(30, Math.max(1, error.retryAfter ?? 2));
        onNotice(
          `${PROVIDER_NAMES[provider]} is limiting requests. Retrying in ${seconds}s…`,
        );
        await sleep(seconds * 1000, signal);
        continue;
      }
      onNotice(null);
      throw error;
    }
  }
}

/**
 * Scans the selected library sources page by page, deduplicating tracks that
 * appear in several sources while remembering every source they belong to.
 */
export async function scanLibrary(args: {
  provider: ProviderId;
  selections: ScanSelection[];
  appleToken?: string;
  signal: AbortSignal;
  callbacks: ScanCallbacks;
}): Promise<SourcedTrack[]> {
  const { provider, selections, appleToken, signal, callbacks } = args;
  const sources: ScanSourceState[] = selections.map((selection) => ({
    ...selection,
    status: "pending",
    processed: 0,
  }));

  const totalExpectedKnown = sources.reduce(
    (sum, source) => sum + (typeof source.expectedTotal === "number" ? source.expectedTotal : 0),
    0,
  );
  const hasUnknownTotals = sources.some(
    (source) => source.expectedTotal === null || source.expectedTotal === undefined,
  );

  let currentKey: string | null = null;
  let totalProcessed = 0;
  let notice: string | null = null;
  const trackMap = new Map<string, SourcedTrack>();

  const emit = () => {
    callbacks.onProgress({
      sources: sources.map((source) => ({ ...source })),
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

  for (const source of sources) {
    if (signal.aborted) throw abortError();
    currentKey = source.key;
    source.status = "scanning";
    emit();

    let offset = 0;
    for (let pageNumber = 0; pageNumber < 2000; pageNumber += 1) {
      if (signal.aborted) throw abortError();
      const page = await fetchPageWithRetry(
        provider,
        source,
        offset,
        appleToken,
        signal,
        setNotice,
      );

      const sourceRef =
        source.kind === "liked"
          ? ({ kind: "liked" } as const)
          : ({ kind: "playlist", id: source.playlistId ?? "", name: source.label } as const);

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
      source.processed += consumed;
      emit();

      if (page.nextOffset === null || page.nextOffset <= offset) break;
      offset = page.nextOffset;
    }

    source.status = "done";
    currentKey = null;
    emit();
  }

  callbacks.onNotice(null);
  return [...trackMap.values()];
}
