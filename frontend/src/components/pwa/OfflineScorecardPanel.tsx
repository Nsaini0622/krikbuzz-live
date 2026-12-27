import {
  WifiOff,
  Clock,
} from "lucide-react";

import {
  readOfflineScorecard,
} from "../../utils/offline-scorecard";

import ScorecardPanel
  from "../scorecard/ScorecardPanel";

export default function OfflineScorecardPanel({
  matchId = "demo",
}: {
  matchId?: string;
}) {
  const saved =
    readOfflineScorecard(matchId);

  if (!saved) {
    return (
      <section className="kb-card kb-stack">
        <WifiOff size={24} />

        <h2>Offline</h2>

        <p className="kb-muted">
          No saved scorecard is available.
          Connect to the internet and open
          the match at least once.
        </p>
      </section>
    );
  }

  const { match, scorecard } = saved;

  return (
    <section
      className="kb-card kb-stack"
      aria-label="Offline scorecard"
    >
      <div className="kb-offline-banner">
        <WifiOff size={20} />

        <div>
          <strong>
            Offline scorecard
          </strong>

          <p className="kb-small">
            Showing previously saved data.
            Scores are not live.
          </p>
        </div>
      </div>

      <h2>{match.name}</h2>

      <div className="kb-offline-score">
        {match.runs}/{match.wickets}
      </div>

      <p className="kb-muted">
        {match.battingTeam} ·
        {" "}
        {match.overs} overs
      </p>

      <p className="kb-row kb-small kb-muted">
        <Clock size={16} />

        Last saved:
        {" "}
        {new Date(
          saved.savedAt
        ).toLocaleString()}
      </p>

      {scorecard && (
        <>
          <p className="kb-small kb-muted">
            Detailed statistics saved at
            ball sequence {scorecard.lastSeq}.
          </p>

          <ScorecardPanel
            scorecard={scorecard}
          />
        </>
      )}
    </section>
  );
}