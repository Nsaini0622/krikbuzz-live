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

  scoreAfter: number;
  wicketsAfter: number;
  legalBallsAfter: number;

  overs: string;
  runRate: number;

  freeHitBefore: boolean;
  freeHitAfter: boolean;

  commentary: string | null;
  createdAt: string;

  match?: MatchSnapshot;
}