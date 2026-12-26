import { useEffect, useState } from "react";

import { Trophy, Sparkles } from "lucide-react";

import {
  fetchInningsSummaries,
} from "../../services/ai.service";

import {
  useMatchStore,
} from "../../stores/match.store";

import type {
  InningsSummary,
} from "../../types/ai";

function mergeSummaries(
  current: InningsSummary[],
  incoming: InningsSummary[]
): InningsSummary[] {
  const items = new Map<string, InningsSummary>();

  for (const item of [
    ...current,
    ...incoming,
  ]) {
    items.set(item.id, item);
  }

  return [...items.values()]
    .sort(
      (a, b) =>
        b.cycle - a.cycle ||
        b.innings - a.innings
    )
    .slice(0, 10);
}

export default function InningsSummaryPanel({
  matchId = "demo",
}: {
  matchId?: string;
}) {
  return (
    <InningsSummaryContent
      key={matchId}
      matchId={matchId}
    />
  );
}

function InningsSummaryContent({
  matchId,
}: {
  matchId: string;
}) {
  const [summaries, setSummaries] =
    useState<InningsSummary[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(false);

  const status = useMatchStore(
    state => state.connectionStatus
  );

  useEffect(() => {
    const controller = new AbortController();

    let active = true;
    let inFlight = false;

    async function load() {
      if (inFlight || !active) {
        return;
      }

      inFlight = true;

      try {
        const data = await fetchInningsSummaries(
          matchId,
          controller.signal
        );

        if (active) {
          setSummaries(previous =>
            mergeSummaries(previous, data)
          );

          setError(false);
        }
      } catch {
        if (active) {
          setError(true);
        }
      } finally {
        inFlight = false;

        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    const timer = window.setInterval(
      () => void load(),
      15000
    );

    return () => {
      active = false;

      controller.abort();

      window.clearInterval(timer);
    };
  }, [matchId, status]);

  useEffect(() => {
    function onSummary(event: Event) {
      const summary = (
        event as CustomEvent<InningsSummary>
      ).detail;

      if (
        !summary ||
        summary.matchId !== matchId
      ) {
        return;
      }

      setSummaries(previous =>
        mergeSummaries(previous, [summary])
      );
    }

    window.addEventListener(
      "krikbuzz:innings-summary",
      onSummary
    );

    return () => {
      window.removeEventListener(
        "krikbuzz:innings-summary",
        onSummary
      );
    };
  }, [matchId]);

  return (
    <section
      id="innings-summary"
      className="kb-card kb-ai-panel"
    >
      <div className="kb-ai-header">
        <div className="kb-ai-icon">
          <Trophy size={22} />
        </div>

        <div>
          <h2 className="kb-heading">
            Innings Highlights
          </h2>

          <p className="kb-muted kb-small">
            Three key moments per innings
          </p>
        </div>
      </div>

      {loading && (
        <p className="kb-muted">
          Loading highlights...
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="kb-ai-error"
        >
          Unable to refresh highlights.
          Retrying automatically.
        </p>
      )}

      {!loading &&
        !error &&
        summaries.length === 0 && (
          <p className="kb-muted kb-small">
            Highlights will appear when
            an innings is completed.
          </p>
        )}

      {summaries.slice(0, 4).map(summary => (
        <article
          key={summary.id}
          className="kb-ai-summary"
        >
          <div className="kb-ai-summary-title">
            <strong>
              Cycle {summary.cycle} ·
              Innings {summary.innings}
            </strong>

            {summary.source === "ai" && (
              <span className="kb-ai-source">
                <Sparkles size={15} />
                AI Highlights
              </span>
            )}
          </div>

          <ol>
            {summary.highlights.map(
              (highlight, index) => (
                <li key={index}>
                  {highlight}
                </li>
              )
            )}
          </ol>
        </article>
      ))}
    </section>
  );
}