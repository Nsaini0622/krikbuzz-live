import { api } from "./api";

import {
  protectedApi,
} from "./protected-api";

import type {
  ChatHistoryResponse,
  SendChatResponse,
} from "../types/chat";

export async function fetchChatHistory(
  matchId = "demo",
  before?: string,
  signal?: AbortSignal
): Promise<ChatHistoryResponse> {
  const response =
    await api.get<ChatHistoryResponse>(
      `/matches/${matchId}/chat`,
      {
        params: {
          limit: 50,
          before,
        },
        signal,
      }
    );

  return response.data;
}

export async function sendChatMessage(
  matchId: string,
  text: string
) {
  const response =
    await protectedApi.post<SendChatResponse>(
      `/matches/${matchId}/chat`,
      {
        text,
      }
    );

  return response.data.message;
}