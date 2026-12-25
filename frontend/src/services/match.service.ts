import { api } from "./api";

import type {
  MatchSnapshot,
  BallEvent,
} from "../types/match";

export async function fetchMatch(
  matchId = "demo"
): Promise<MatchSnapshot> {
  const { data } = await api.get<{
    match: MatchSnapshot;
  }>(`/matches/${matchId}`);

  return data.match;
}

export async function fetchRecentBalls(
  matchId = "demo"
): Promise<BallEvent[]> {
  const { data } = await api.get<{
    balls: BallEvent[];
  }>(`/matches/${matchId}/recent-balls`);

  return data.balls;
}

export async function fetchBallsSince(
  matchId: string,
  since: number
): Promise<BallEvent[]> {
  const { data } = await api.get<{
    balls: BallEvent[];
  }>(`/matches/${matchId}/balls`, {
    params: { since },
  });

  return data.balls;
}