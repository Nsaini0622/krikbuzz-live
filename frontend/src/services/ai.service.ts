import { api } from "./api";

import type {
  AskMatchResponse,
  InningsSummary,
} from "../types/ai";

export async function askMatch(
  matchId: string,
  question: string
): Promise<AskMatchResponse> {
  const response =
    await api.post<AskMatchResponse>(
      `/matches/${matchId}/ask`,
      { question },
      { timeout: 15000 }
    );

  return response.data;
}

export async function fetchInningsSummaries(
  matchId: string,
  signal?: AbortSignal
): Promise<InningsSummary[]> {
  const response = await api.get<{
    summaries: InningsSummary[];
  }>(
    `/matches/${matchId}/summaries`,
    { signal }
  );

  return response.data.summaries;
}