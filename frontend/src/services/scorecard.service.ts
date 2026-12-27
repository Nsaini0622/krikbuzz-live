import { api } from "./api";
import type { Scorecard } from "../types/scorecard";

export async function fetchScorecard(
  matchId = "demo",
  signal?: AbortSignal
): Promise<Scorecard> {
  const response = await api.get(
    `/matches/${matchId}/scorecard`,
    { signal }
  );

  return response.data.scorecard;
}