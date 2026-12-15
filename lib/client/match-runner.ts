import type { AnalysisResult, SourcedTrack, Top2000Dataset } from "@/lib/top2000/types";

let nextRunId = 1;

function aborted(): DOMException {
  return new DOMException("Matching cancelled", "AbortError");
}

interface WorkerReply {
  type: "result" | "error";
  runId: number;
  result?: AnalysisResult;
  message?: string;
}

function runInWorker(tracks: SourcedTrack[], signal: AbortSignal): Promise<AnalysisResult> {
  return new Promise((resolve, reject) => {
    const runId = nextRunId;
    nextRunId += 1;
    const worker = new Worker(new URL("../../workers/match.worker.ts", import.meta.url), {
      type: "module",
    });
    let settled = false;

    const cleanup = () => {
      worker.terminate();
      signal.removeEventListener("abort", onAbort);
    };
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      cleanup();
      callback();
    };
    const onAbort = () => finish(() => reject(aborted()));

    signal.addEventListener("abort", onAbort, { once: true });
    worker.onmessage = (event: MessageEvent<WorkerReply>) => {
      const data = event.data;
      if (!data || data.runId !== runId) return;
      if (data.type === "result" && data.result) {
        finish(() => resolve(data.result as AnalysisResult));
      } else {
        finish(() => reject(new Error(data.message ?? "Could not compare the songs.")));
      }
    };
    worker.onerror = (event) => {
      event.preventDefault();
      finish(() => reject(new Error(event.message || "The comparison worker failed to start.")));
    };
    worker.onmessageerror = () => {
      finish(() => reject(new Error("The comparison worker returned unreadable data.")));
    };

    worker.postMessage({ type: "match", runId, tracks });
    if (signal.aborted) onAbort();
  });
}

async function runOnMainThread(
  tracks: SourcedTrack[],
  signal: AbortSignal,
): Promise<AnalysisResult> {
  if (signal.aborted) throw aborted();
  const [{ analyzeLibrary }, datasetModule] = await Promise.all([
    import("@/lib/top2000/match"),
    import("@/data/top2000/2026.json"),
  ]);
  if (signal.aborted) throw aborted();
  const dataset = datasetModule.default as Top2000Dataset;
  return analyzeLibrary(tracks, dataset);
}

/**
 * Compares the scanned library against the Top 2000 without blocking the UI.
 * Falls back to the same pure matcher on the main thread if a Web Worker
 * cannot be started (for example in an unusual embedded browser).
 */
export async function runMatcher(
  tracks: SourcedTrack[],
  signal: AbortSignal,
): Promise<AnalysisResult> {
  if (signal.aborted) throw aborted();

  if (typeof Worker !== "undefined") {
    try {
      return await runInWorker(tracks, signal);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      console.warn("[matcher] Web Worker unavailable; using main thread instead.", error);
    }
  }

  return runOnMainThread(tracks, signal);
}
