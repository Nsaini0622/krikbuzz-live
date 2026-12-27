import type {
  InningsScorecard,
} from "../../types/scorecard";

interface Props {
  innings: InningsScorecard;
}

export default function BowlingTable({
  innings,
}: Props) {
  return (
    <section className="kb-stack">
      <h3 className="kb-heading">
        {innings.bowlingTeam} bowling
      </h3>

      {innings.bowling.length === 0 ? (
        <div className="kb-empty">
          Bowling statistics will appear after the
          first delivery.
        </div>
      ) : (
<div
  className="kb-table-wrap"
  tabIndex={0}
  role="region"
  aria-label="Bowling scorecard"
>
            <table
            className="kb-table"
            aria-label={`${innings.bowlingTeam} bowling statistics`}
          >
            <thead>
              <tr>
                <th scope="col">Bowler</th>
                <th scope="col">O</th>
                <th scope="col">M</th>
                <th scope="col">R</th>
                <th scope="col">W</th>
                <th scope="col">Wd</th>
                <th scope="col">Nb</th>
                <th scope="col">Econ</th>
              </tr>
            </thead>

            <tbody>
              {innings.bowling.map((player) => (
                <tr key={player.id}>
                  <td className="kb-player-name">
                    {player.name}
                  </td>

                  <td>{player.overs}</td>
                  <td>{player.maidens}</td>
                  <td>{player.runs}</td>

                  <td className="kb-primary">
                    <strong>{player.wickets}</strong>
                  </td>

                  <td>{player.wides}</td>
                  <td>{player.noBalls}</td>
                  <td>{player.economy.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}