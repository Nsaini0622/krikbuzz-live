import {
  Wifi,
  WifiOff,
  RefreshCw,
  History,
} from "lucide-react";

import type {
  ConnectionStatus as Status,
} from "../../types/match";

interface Props {
  status: Status;
  lastSeq: number;
}

export default function ConnectionStatus({
  status,
  lastSeq,
}: Props) {
  const config = {
    live: {
      label: "Live connection",
      color: "text-emerald-400",
      icon: Wifi,
    },

    connecting: {
      label: "Connecting...",
      color: "text-sky-400",
      icon: RefreshCw,
    },

    replaying: {
      label: "Recovering missed balls",
      color: "text-sky-400",
      icon: History,
    },

    reconnecting: {
      label: "Reconnecting...",
      color: "text-amber-400",
      icon: RefreshCw,
    },

    offline: {
      label: "You are offline",
      color: "text-red-400",
      icon: WifiOff,
    },
  };

  const current = config[status];

  const Icon = current.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className="
        flex flex-wrap items-center
        justify-between gap-3
        rounded-xl border
        border-slate-800
        bg-slate-900/70
        px-4 py-3
      "
    >
      <div
        className={`
          flex items-center gap-2
          text-sm font-medium
          ${current.color}
        `}
      >
        <Icon
          size={16}
          className={
            status === "connecting" ||
            status === "reconnecting"
              ? "animate-spin"
              : ""
          }
        />

        {current.label}
      </div>

      <span
        className="
          text-xs text-slate-400
          tabular-nums
        "
      >
        Last received: #{lastSeq}
      </span>
    </div>
  );
}