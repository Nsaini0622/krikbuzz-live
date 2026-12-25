import { api } from "./api";

import type {
  MatchSnapshot,
  BallEvent,
} from "../types/match";

export async function fetchMatch(
  matchId = "demo"
): Promise<MatchSnapshot> {
  const response = await api.get<{
    match: MatchSnapshot;
  }>(`/matches/${matchId}`);

  return response.data.match;
}

export async function fetchRecentBalls(
  matchId = "demo"
): Promise<BallEvent[]> {
  const response = await api.get<{
    balls: BallEvent[];
  }>(`/matches/${matchId}/recent-balls`);

  return response.data.balls;
}

export async function fetchBallsSince(
  matchId: string,
  since: number
): Promise<BallEvent[]> {
  const response = await api.get<{
    balls: BallEvent[];
  }>(`/matches/${matchId}/balls`, {
    params: {
      since,
    },
  });

  return response.data.balls;
}