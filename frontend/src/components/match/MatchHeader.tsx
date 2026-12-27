import { Wifi, WifiOff, RefreshCw } from "lucide-react";

import type {
  MatchSnapshot,
  ConnectionStatus,
} from "../../types/match";

interface Props {
  match: MatchSnapshot;
  status: ConnectionStatus;
  lastSeq: number;
}

export default function MatchHeader({
  match,
  status,
  lastSeq,
}: Props) {
  const labels: Record<ConnectionStatus, string> = {
    live: "Connected",
    connecting: "Connecting",
    replaying: "Syncing deliveries",
    reconnecting: "Reconnecting",
    offline: "Offline",
  };

  const StatusIcon =
    status === "live"
      ? Wifi
      : status === "offline"
        ? WifiOff
        : RefreshCw;

  return (
    <section aria-label="Match information">
      <div className="kb-row kb-between kb-wrap">
        <div className="kb-row kb-wrap">
          <span className="kb-status kb-primary">
            <span
              className="kb-dot kb-live-dot"
              aria-hidden="true"
            />
            {match.status}
          </span>

          <span className="kb-small kb-muted">
            T20 · Simulated match
          </span>
        </div>

        <span
          className={`kb-status ${
            status === "live"
              ? "kb-primary"
              : "kb-muted"
          }`}
          role="status"
        >
          <StatusIcon size={15} aria-hidden="true" />
          {labels[status]}
        </span>
      </div>

      <h1 className="kb-match-title">
        {match.teamA} vs {match.teamB}
      </h1>

      <div className="kb-row kb-wrap kb-small kb-muted">
        <span>Demo T20 Series</span>
        <span>·</span>
        <span>Cycle {match.currentCycle}</span>
        <span>·</span>
        <span>Delivery #{lastSeq}</span>
      </div>
    </section>
  );
}