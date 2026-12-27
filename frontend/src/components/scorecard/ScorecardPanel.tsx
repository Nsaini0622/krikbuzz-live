import { useState } from "react";

import type { Scorecard } from "../../types/scorecard";
import InningsTabs from "./InningsTabs";
import BattingTable from "./BattingTable";
import BowlingTable from "./BowlingTable";

interface Props {
  scorecard: Scorecard;
}

export default function ScorecardPanel({
  scorecard,
}: Props) {
  const [selected, setSelected] =
    useState<number | null>(null);

  const selectedInnings =
    scorecard.innings.find(
      (item) =>
        item.number ===
        (selected ?? scorecard.currentInnings)
    ) ?? scorecard.innings[0];

  if (!selectedInnings) {
    return (
      <div className="kb-empty">
        No innings data available.
      </div>
    );
  }

  return (
    <div className="kb-stack">
      <InningsTabs
        innings={scorecard.innings}
        selected={selectedInnings.number}
        onChange={setSelected}
      />

      <BattingTable innings={selectedInnings} />

      <BowlingTable innings={selectedInnings} />
    </div>
  );
}