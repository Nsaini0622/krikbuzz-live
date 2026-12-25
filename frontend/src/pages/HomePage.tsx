import { useState } from "react";

import MatchNavbar from "../components/layout/MatchNavbar";
import MatchHeader from "../components/match/MatchHeader";
import DetailedScoreboard from "../components/match/DetailedScoreboard";
import RecentOvers from "../components/match/RecentOvers";
import CommentaryFeed from "../components/match/CommentaryFeed";

import ScorecardPanel from "../components/scorecard/ScorecardPanel";

import LoadingSkeleton from "../components/ui/LoadingSkeleton";
import ErrorState from "../components/ui/ErrorState";

import { useLiveMatch } from "../hooks/useLiveMatch";
import { useScorecard } from "../hooks/useScorecard";

import { useMatchStore } from "../stores/match.store";
import { useThemeStore } from "../stores/theme.store";

type View = "live" | "scorecard" | "commentary" | "overs";

const views: {
  id: View;
  label: string;
}[] = [
  { id: "live", label: "Live" },
  { id: "scorecard", label: "Scorecard" },
  { id: "commentary", label: "Commentary" },
  { id: "overs", label: "Overs" },
];

export default function HomePage() {
  const [view, setView] = useState<View>("live");

  const theme = useThemeStore((state) => state.theme);

  const { status } = useLiveMatch("demo");

  const match = useMatchStore((state) => state.match);
  const balls = useMatchStore((state) => state.balls);
  const loading = useMatchStore((state) => state.loading);
  const error = useMatchStore((state) => state.error);

  const lastSeq = useMatchStore(
    (state) => state.lastReceivedSeq
  );

  const {
    scorecard,
    loading: scorecardLoading,
    error: scorecardError,
    retry: retryScorecard,
  } = useScorecard("demo");

  const currentScorecard =
    scorecard?.cycle === match?.currentCycle
      ? scorecard
      : null;

  const currentInnings =
    currentScorecard?.innings.find(
      (item) => item.number === match?.innings
    );

  const currentBalls = balls.filter(
    (ball) => ball.cycle === match?.currentCycle
  );

  function renderScorecard() {
    if (currentScorecard) {
      return (
        <ScorecardPanel
          key={currentScorecard.cycle}
          scorecard={currentScorecard}
        />
      );
    }

    if (scorecardError) {
      return (
        <ErrorState
          message={scorecardError}
          onRetry={retryScorecard}
        />
      );
    }

    if (scorecardLoading || !currentScorecard) {
      return <LoadingSkeleton />;
    }

    return null;
  }

  return (
    <div className="kb-app" data-theme={theme}>
      <a className="kb-skip-link" href="#match-centre">
        Skip to match centre
      </a>

      <MatchNavbar />

      <main
        id="match-centre"
        className="kb-container kb-stack"
      >
        {!match && loading && <LoadingSkeleton />}

        {!match && !loading && (
          <ErrorState
            message={error ?? "Match unavailable"}
            onRetry={() => window.location.reload()}
          />
        )}

        {match && (
          <>
            <MatchHeader
              match={match}
              status={status}
              lastSeq={lastSeq}
            />

            {status !== "live" && (
              <div
                className="kb-card kb-small kb-muted"
                role="status"
              >
                {status === "offline"
                  ? "You are offline. Showing the last available score."
                  : "Synchronizing live match data..."}
              </div>
            )}

            <DetailedScoreboard
              match={match}
              scorecard={currentScorecard}
            />

            {scorecardError && currentScorecard && (
              <div className="kb-card kb-small">
                <p className="kb-muted">
                  Detailed statistics may be outdated.
                  Live scores will continue updating.
                </p>

                <button
                  className="kb-button"
                  onClick={retryScorecard}
                >
                  Refresh statistics
                </button>
              </div>
            )}

            <div className="kb-grid">
              <section
                id="match-details"
                className="kb-card kb-stack"
              >
                <div
                  className="kb-tabs"
                  role="group"
                  aria-label="Match centre views"
                >
                  {views.map((item) => (
                    <button
                      key={item.id}
                      className="kb-tab"
                      aria-pressed={view === item.id}
                      onClick={() => setView(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {view === "live" && (
                  <CommentaryFeed balls={currentBalls} />
                )}

                {view === "scorecard" && renderScorecard()}

                {view === "commentary" && (
                  <CommentaryFeed balls={balls} />
                )}

                {view === "overs" && (
                  <RecentOvers
                    overs={currentInnings?.recentOvers ?? []}
                  />
                )}
              </section>

              <aside className="kb-stack">
                <div className="kb-card">
                  <RecentOvers
                    overs={currentInnings?.recentOvers ?? []}
                  />
                </div>

                <section className="kb-card kb-stack">
                  <h2 className="kb-heading">
                    Match information
                  </h2>

                  <div className="kb-row kb-between">
                    <span className="kb-muted">Format</span>
                    <strong>T20</strong>
                  </div>

                  <div className="kb-row kb-between">
                    <span className="kb-muted">Match ID</span>
                    <strong>{match.id}</strong>
                  </div>

                  <div className="kb-row kb-between">
                    <span className="kb-muted">Cycle</span>
                    <strong>{match.currentCycle}</strong>
                  </div>

                  <div className="kb-row kb-between">
                    <span className="kb-muted">Sequence</span>
                    <strong>{lastSeq}</strong>
                  </div>

                  <div className="kb-row kb-between">
                    <span className="kb-muted">Source</span>
                    <strong>Simulator</strong>
                  </div>
                </section>
              </aside>
            </div>
          </>
        )}
      </main>

      <footer className="kb-container kb-small kb-muted">
        Krikbuzz Live · Real-time cricket match centre.
        Scores are generated by a demonstration simulator.
      </footer>
    </div>
  );
}