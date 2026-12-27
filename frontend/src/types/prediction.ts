export type PredictionBucket =
  | "0-5"
  | "6-10"
  | "11+";

export type PredictionStatus =
  | "PENDING"
  | "LOCKED"
  | "SCORED"
  | "CANCELLED";

export interface PredictionWindow {
  matchId: string;
  cycle: number;
  innings: number;
  lastSeq: number;
  open: boolean;
  over: number | null;
  reason: string | null;
}

export interface Prediction {
  id: string;
  matchId: string;
  cycle: number;
  innings: number;
  over: number;
  bucket: PredictionBucket;
  status: PredictionStatus;
  points: number;
  actualRuns: number | null;
  createdAt: string;
  scoredAt: string | null;
}

export interface PredictionInput {
  cycle: number;
  innings: number;
  over: number;
  bucket: PredictionBucket;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  points: number;
  predictions: number;
  exactMatches: number;
  accuracy: number;
}

export interface LeaderboardResponse {
  matchId: string;
  lastSeq: number;
  currentCycle: number;
  totalFans: number;
  leaderboard: LeaderboardEntry[];
}