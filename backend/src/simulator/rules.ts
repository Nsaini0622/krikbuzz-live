import { BOWLING_ORDER } from "./teams";

export const MAX_OVERS = 20;
export const BALLS_PER_OVER = 6;
export const MAX_LEGAL_BALLS = 120;
export const MAX_WICKETS = 10;

export function formatOvers(legalBalls: number): string {
  const overs = Math.floor(legalBalls / BALLS_PER_OVER);
  const balls = legalBalls % BALLS_PER_OVER;

  return `${overs}.${balls}`;
}

export function calculateRunRate(
  runs: number,
  legalBalls: number
): number {
  if (legalBalls === 0) return 0;

  return Number(
    ((runs * BALLS_PER_OVER) / legalBalls).toFixed(2)
  );
}

export function calculateRequiredRunRate(
  runs: number,
  target: number | null,
  legalBalls: number
): number | null {
  if (target === null) return null;

  const remainingRuns = Math.max(0, target - runs);
  const remainingBalls = MAX_LEGAL_BALLS - legalBalls;

  if (remainingRuns === 0) return 0;
  if (remainingBalls <= 0) return null;

  return Number(
    ((remainingRuns * 6) / remainingBalls).toFixed(2)
  );
}

export function getBowlerIndex(legalBalls: number): number {
  const over = Math.floor(legalBalls / BALLS_PER_OVER);

  return BOWLING_ORDER[over % BOWLING_ORDER.length];
}

export function isInningsComplete(state: {
  runs: number;
  wickets: number;
  legalBalls: number;
  target: number | null;
}): boolean {
  return (
    state.wickets >= MAX_WICKETS ||
    state.legalBalls >= MAX_LEGAL_BALLS ||
    (state.target !== null && state.runs >= state.target)
  );
}

export function getMatchResult(
  firstTeam: string,
  secondTeam: string,
  firstRuns: number,
  secondRuns: number,
  secondWickets: number
): string {
  if (secondRuns > firstRuns) {
    return `${secondTeam} won by ${10 - secondWickets} wickets`;
  }

  if (firstRuns > secondRuns) {
    return `${firstTeam} won by ${firstRuns - secondRuns} runs`;
  }

  return "Match tied";
}