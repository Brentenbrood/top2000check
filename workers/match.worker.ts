import datasetJson from "@/data/top2000/2026.json";
import { analyzeLibrary, Top2000Matcher } from "@/lib/top2000/match";
import type { AnalysisResult, SourcedTrack, Top2000Dataset } from "@/lib/top2000/types";

interface MatchRequest {
  type: "match";
  runId: number;
  tracks: SourcedTrack[];
}

type MatchResponse =
  | { type: "result"; runId: number; result: AnalysisResult }
  | { type: "error"; runId: number; message: string };

const scope = self as unknown as DedicatedWorkerGlobalScope;
const dataset = datasetJson as Top2000Dataset;
const matcher = new Top2000Matcher(dataset.entries);

scope.onmessage = (event: MessageEvent<MatchRequest>) => {
  const { type, runId, tracks } = event.data;
  if (type !== "match") return;
  try {
    const result = analyzeLibrary(tracks, dataset, matcher);
    const response: MatchResponse = { type: "result", runId, result };
    scope.postMessage(response);
  } catch (error) {
    const response: MatchResponse = {
      type: "error",
      runId,
      message: error instanceof Error ? error.message : "Could not compare the songs.",
    };
    scope.postMessage(response);
  }
};
