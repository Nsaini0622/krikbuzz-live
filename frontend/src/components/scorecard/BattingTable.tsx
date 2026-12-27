import type {
  InningsScorecard,
} from "../../types/scorecard";

interface Props {
  innings: InningsScorecard;
}

export default function BattingTable({
  innings,
}: Props) {
  const played = innings.batting.filter(
    (player) => player.hasBatted
  );

  const remaining = innings.batting.filter(
    (player) => !player.hasBatted
  );

  return (
    <section className="kb-stack">
      <h3 className="kb-heading">
        {innings.battingTeam} batting
      </h3>

<div
  className="kb-table-wrap"
  tabIndex={0}
  role="region"
  aria-label="Batting scorecard"
>
        <table
          className="kb-table"
          aria-label={`${innings.battingTeam} batting statistics`}
        >
          <thead>
            <tr>
              <th scope="col">Batter</th>
              <th scope="col">R</th>
              <th scope="col">B</th>
              <th scope="col">4s</th>
              <th scope="col">6s</th>
              <th scope="col">SR</th>
            </tr>
          </thead>

          <tbody>
            {played.map((player) => (
              <tr key={player.id}>
                <td>
                  <div
                    className={`kb-player-name ${
                      player.isStriker
                        ? "kb-primary"
                        : ""
                    }`}
                  >
                    {player.name}

                    {player.isStriker && (
                      <span aria-label="On strike">
                        {" *"}
                      </span>
                    )}
                  </div>

                  <div className="kb-dismissal">
                    {player.dismissal}
                  </div>
                </td>

                <td><strong>{player.runs}</strong></td>
                <td>{player.balls}</td>
                <td>{player.fours}</td>
                <td>{player.sixes}</td>
                <td>{player.strikeRate.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="kb-stat">
        <div className="kb-row kb-between">
          <strong>Extras</strong>
          <strong>{innings.extras.total}</strong>
        </div>

        <div className="kb-small kb-muted">
          Wd {innings.extras.wides},
          Nb {innings.extras.noBalls},
          B {innings.extras.byes},
          Lb {innings.extras.legByes}
        </div>
      </div>

      <div className="kb-stat kb-row kb-between">
        <strong>Total</strong>

        <strong>
          {innings.runs}/{innings.wickets}
          {" "}
          ({innings.overs} overs)
        </strong>
      </div>

      {remaining.length > 0 && (
        <div>
          <strong className="kb-small">
            {innings.completed
              ? "Did not bat"
              : "Yet to bat"}
          </strong>

          <p className="kb-small kb-muted">
            {remaining.map((player) => player.name).join(", ")}
          </p>
        </div>
      )}
    </section>
  );
}