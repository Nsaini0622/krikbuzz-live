
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useState,
} from "react";

import NotificationPanel from "../components/notifications/NotificationPanel";
import InstallAppButton from "../components/pwa/InstallAppButton";
import OfflineScorecardPanel from "../components/pwa/OfflineScorecardPanel";
import DeferredSection from "../components/ui/DeferredSection";

import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { saveOfflineScorecard } from "../utils/offline-scorecard";


import PredictionPanel from "../components/predictions/PredictionPanel";
import PredictionHistory from "../components/predictions/PredictionHistory";
import Leaderboard from "../components/leaderboard/Leaderboard";

import { usePredictions } from "../hooks/usePredictions";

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
const ChatPanel = lazy(
  () => import("../components/chat/ChatPanel")
);

const AskMatchPanel = lazy(
  () => import("../components/ai/AskMatchPanel")
);

const InningsSummaryPanel = lazy(
  () => import("../components/ai/InningsSummaryPanel")
);

type View =
  | "live"
  | "scorecard"
  | "commentary"
  | "overs"
  | "predictions"
  | "leaderboard";

const views: {
  id: View;
  label: string;
}[] = [
  { id: "live", label: "Live" },
  { id: "scorecard", label: "Scorecard" },
  { id: "commentary", label: "Commentary" },
  { id: "overs", label: "Overs" },
  { id: "predictions", label: "My Predictions" },
  { id: "leaderboard", label: "Leaderboard" },
];

export default function HomePage() {
  const [view, setView] = useState<View>("live");

  const theme = useThemeStore((state) => state.theme);

  const { status } = useLiveMatch("demo");

  const predictions = usePredictions("demo");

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

  const online = useOnlineStatus();

  // Phase 10: Save scorecard for offline access.
  useEffect(() => {
    if (
      online &&
      status === "live" &&
      match
    ) {
      saveOfflineScorecard(
        match,
        currentScorecard
      );
    }
  }, [
    online,
    status,
    match,
    currentScorecard,
  ]);

  const currentInnings =
    currentScorecard?.innings.find(
      (item) => item.number === match?.innings
    );

  const currentBalls = useMemo(
  () =>
    balls.filter(
      (ball) =>
        ball.cycle === match?.currentCycle
    ),
  [balls, match?.currentCycle]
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

  // Phase 10: Offline scorecard fallback.
  if (!online) {
    return (
      <div
        className="kb-app"
        data-theme={theme}
      >
        <MatchNavbar />

        <main className="kb-container kb-stack">
          <OfflineScorecardPanel
            matchId="demo"
          />
        </main>
      </div>
    );
  }

  return (
    <div className="kb-app" data-theme={theme}>
      <a
        className="kb-skip-link"
        href="#match-centre"
      >
        Skip to match centre
      </a>

      <MatchNavbar />

      <main
  id="match-centre"
  tabIndex={-1}
  className="kb-container kb-stack"
>
        {!match && loading && (
          <LoadingSkeleton />
        )}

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

            {/* Phase 10: PWA installation */}
            <div className="kb-row kb-wrap">
              <InstallAppButton />
            </div>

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

            <a
              href="#fan-chat"
              className="kb-button"
            >
              Fan Chat
            </a>

            {/* Quick navigation buttons */}
            <div className="kb-row kb-wrap">
              <a
                href="#ask-match"
                className="kb-button"
              >
                Ask the Match
              </a>

              <a
                href="#innings-summary"
                className="kb-button"
              >
                Innings Highlights
              </a>

              <a
                className="kb-button"
                href="#prediction-panel"
              >
                Predict Next Over
              </a>

              <button
                type="button"
                className="kb-button"
                onClick={() => {
                  setView("predictions");

                  document
                    .getElementById("match-details")
                    ?.scrollIntoView({
                      block: "start",
                    });
                }}
              >
                My Predictions
              </button>

              <button
                type="button"
                className="kb-button"
                onClick={() => {
                  setView("leaderboard");

                  document
                    .getElementById("match-details")
                    ?.scrollIntoView({
                      block: "start",
                    });
                }}
              >
                View Leaderboard
              </button>
            </div>

            {scorecardError && currentScorecard && (
              <div className="kb-card kb-small">
                <p className="kb-muted">
                  Detailed statistics may be outdated.
                  Live scores will continue updating.
                </p>

                <button
                  type="button"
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
                      type="button"
                      key={item.id}
                      className="kb-tab"
                      aria-pressed={view === item.id}
                      onClick={() => setView(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* Live commentary */}
                {view === "live" && (
                  <CommentaryFeed
                    balls={currentBalls}
                  />
                )}

                {/* Detailed scorecard */}
                {view === "scorecard" &&
                  renderScorecard()}

                {/* Complete commentary */}
                {view === "commentary" && (
                  <CommentaryFeed balls={balls} />
                )}

                {/* Recent overs */}
                {view === "overs" && (
                  <RecentOvers
                    overs={
                      currentInnings?.recentOvers ?? []
                    }
                  />
                )}

                {/* Prediction history */}
                {view === "predictions" && (
                  <PredictionHistory
                    predictions={predictions.history}
                  />
                )}

                {/* Full leaderboard */}
                {view === "leaderboard" && (
                  <Leaderboard
                    data={predictions.leaderboard}
                    loading={predictions.loading}
                  />
                )}
              </section>

              <aside className="kb-stack">
                {/* Next-over prediction panel */}
                <PredictionPanel
                  key={[
                    predictions.predictionWindow?.cycle,
                    predictions.predictionWindow?.innings,
                    predictions.predictionWindow?.over,
                  ].join("-")}
                  predictionWindow={
                    predictions.predictionWindow
                  }
                  history={predictions.history}
                  submitting={predictions.submitting}
                  error={predictions.submitError}
                  connected={
                    status === "live" &&
                    !predictions.error
                  }
                  onSubmit={predictions.submit}
                />

                {/* Prediction error state */}
                {predictions.error && (
                  <ErrorState
                    message={predictions.error}
                    onRetry={predictions.refresh}
                  />
                )}

                {/* Sidebar leaderboard */}
                {view !== "leaderboard" && (
                  <Leaderboard
                    data={predictions.leaderboard}
                    loading={predictions.loading}
                  />
                )}

                {/* Recent overs */}
                <div className="kb-card">
                  <RecentOvers
                    overs={
                      currentInnings?.recentOvers ?? []
                    }
                  />
                </div>

                {/* Match information */}
                <section className="kb-card kb-stack">
                  <h2 className="kb-heading">
                    Match information
                  </h2>

                  <div className="kb-row kb-between">
                    <span className="kb-muted">
                      Format
                    </span>
                    <strong>T20</strong>
                  </div>

                  <div className="kb-row kb-between">
                    <span className="kb-muted">
                      Match ID
                    </span>
                    <strong>{match.id}</strong>
                  </div>

                  <div className="kb-row kb-between">
                    <span className="kb-muted">
                      Cycle
                    </span>
                    <strong>{match.currentCycle}</strong>
                  </div>

                  <div className="kb-row kb-between">
                    <span className="kb-muted">
                      Sequence
                    </span>
                    <strong>{lastSeq}</strong>
                  </div>

                  <div className="kb-row kb-between">
                    <span className="kb-muted">
                      Source
                    </span>
                    <strong>Simulator</strong>
                  </div>
                </section>

                {/* Phase 10: Wicket push notifications */}
                <NotificationPanel />

<Suspense fallback={<LoadingSkeleton />}>
  <ChatPanel key="demo" matchId="demo" />
</Suspense>

<Suspense fallback={<LoadingSkeleton />}>
  <AskMatchPanel matchId="demo" />
</Suspense>

<DeferredSection
  minHeight={180}
  rootMargin="200px"
>
  <Suspense fallback={<LoadingSkeleton />}>
    <InningsSummaryPanel matchId="demo" />
  </Suspense>
</DeferredSection>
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
