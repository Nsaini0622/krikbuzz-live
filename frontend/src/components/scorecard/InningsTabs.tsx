import type {
  InningsScorecard,
} from "../../types/scorecard";

interface Props {
  innings: InningsScorecard[];
  selected: number;
  onChange: (innings: number) => void;
}

export default function InningsTabs({
  innings,
  selected,
  onChange,
}: Props) {
  return (
    <div
      className="kb-tabs"
      role="group"
      aria-label="Select innings"
    >
      {innings.map((item) => (
        <button
          type="button"
          key={item.number}
          className="kb-tab"
          aria-pressed={selected === item.number}
          onClick={() => onChange(item.number)}
        >
          {item.battingTeam}

          <div className="kb-small">
            {item.runs}/{item.wickets}
            {" · "}
            {item.overs}
          </div>
        </button>
      ))}
    </div>
  );
}