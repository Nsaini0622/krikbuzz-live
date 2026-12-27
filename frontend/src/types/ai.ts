export interface AskMatchResponse {
  answer: string;
  source: string;
  asOfSeq: number;
  cycle: number;
  innings: number;
}

export interface CommentaryUpdatedEvent {
  type: "commentary_updated";
  matchId: string;
  ballId: string;
  seq: number;
  commentary: string;
  commentarySource: string;
}

export interface InningsSummary {
  id: string;
  matchId: string;
  cycle: number;
  innings: number;
  highlights: string[];
  source: string;
  createdAt: string;
}

export interface InningsSummaryEvent {
  type: "innings_summary";
  matchId: string;
  summary: InningsSummary;
}