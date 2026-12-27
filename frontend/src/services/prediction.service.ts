import { api } from "./api";
import { protectedApi } from "./protected-api";

import type {
  PredictionWindow,
  PredictionInput,
  Prediction,
  LeaderboardResponse,
} from "../types/prediction";

export async function fetchPredictionWindow(
  matchId = "demo",
  signal?: AbortSignal
): Promise<PredictionWindow> {
  const response = await api.get(
    `/matches/${matchId}/predictions/window`,
    { signal }
  );

  return response.data.window;
}

export async function createPrediction(
  matchId: string,
  input: PredictionInput
): Promise<Prediction> {
  const response = await protectedApi.post(
    `/matches/${matchId}/predictions`,
    input
  );

  return response.data.prediction;
}

export async function fetchPredictionHistory(
  matchId = "demo",
  signal?: AbortSignal
): Promise<Prediction[]> {
  const response = await protectedApi.get(
    `/matches/${matchId}/predictions/me`,
    { signal }
  );

  return response.data.predictions;
}

export async function fetchLeaderboard(
  matchId = "demo",
  signal?: AbortSignal
): Promise<LeaderboardResponse> {
  const response = await api.get(
    `/matches/${matchId}/leaderboard`,
    { signal }
  );

  return response.data;
}