export interface BatterStats {
  id: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  dismissal: string;
  isOut: boolean;
  hasBatted: boolean;
  isStriker: boolean;
  isNonStriker: boolean;
}

export interface BowlerStats {
  id: string;
  name: string;
  legalBalls: number;
  overs: string;
  maidens: number;
  runs: number;
  wickets: number;
  wides: number;
  noBalls: number;
  economy: number;
}

export interface OverStats {
  over: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  bowler: string;
  deliveries: {
    seq: number;
    label: string;
    isWicket: boolean;
    isLegal: boolean;
  }[];
}

export interface InningsScorecard {
  number: number;
  battingTeam: string;
  bowlingTeam: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  runRate: number;
  target: number | null;
  completed: boolean;

  extras: {
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
    total: number;
  };

  batting: BatterStats[];
  bowling: BowlerStats[];
  recentOvers: OverStats[];
}

export interface Scorecard {
  matchId: string;
  cycle: number;
  lastSeq: number;
  currentCycle: number;
  currentInnings: number;
  innings: InningsScorecard[];
}