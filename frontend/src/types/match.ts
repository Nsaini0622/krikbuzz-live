import type {
  ChatMessageEvent,
} from "./chat";


import type {
  CommentaryUpdatedEvent,
  InningsSummaryEvent,
} from "./ai";

export interface MatchSnapshot {
  id: string;
  name: string;
  teamA: string;
  teamB: string;

  battingTeam: string;
  bowlingTeam: string;

  status: string;

  currentCycle: number;
  innings: number;
  lastSeq: number;

  runs: number;
  wickets: number;
  legalBalls: number;

  overs: string;
  runRate: number;

  target: number | null;
  requiredRunRate: number | null;

  freeHit: boolean;
  lastResult: string | null;

  inningsCompleted?: boolean;
}

export interface BallEvent {
  type: "ball";

  id: string;
  matchId: string;

  seq: number;
  cycle: number;
  innings: number;

  over: number;
  ballInOver: number;

  batter: string;
  bowler: string;

  battingTeam: string;
  bowlingTeam: string;

  batterRuns: number;
  extraRuns: number;
  totalRuns: number;

  extraType: string;

  isLegal: boolean;
  isWicket: boolean;

  wicketType: string | null;
  dismissedPlayer?: string | null;

  scoreAfter: number;
  wicketsAfter: number;
  legalBallsAfter: number;

  overs: string;
  runRate: number;

  freeHitBefore: boolean;
  freeHitAfter: boolean;

  commentary: string | null;
  commentarySource?: string | null;

  createdAt: string;

  match?: MatchSnapshot;
}

export type ConnectionStatus =
  | "connecting"
  | "replaying"
  | "live"
  | "reconnecting"
  | "offline";

export type WebSocketMessage =
  | BallEvent
  | {
      type: "connected";
      matchId: string;
      since: number;
    }
  | {
      type: "replay_start";
      matchId: string;
      since: number;
      until: number;
    }
  | {
      type: "replay_complete";
      matchId: string;
      lastSeq: number;
    }
  | {
      type: "resync_required";
      expected?: number;
      received?: number;
      reset?: boolean;
      latest?: number;
      reason?: string;
    }
  | {
      type: "error";
      message: string;
  }
  
  | {
    type: "leaderboard_updated";
    matchId: string;
    lastSeq: number;
    cycle: number;
    innings: number;
    over: number;
  }
  | ChatMessageEvent
  | CommentaryUpdatedEvent
| InningsSummaryEvent;