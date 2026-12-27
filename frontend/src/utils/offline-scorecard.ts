import type {
  MatchSnapshot,
} from "../types/match";

import type {
  Scorecard,
} from "../types/scorecard";

export interface OfflineScorecard {
  version: 1;

  match: MatchSnapshot;
  scorecard: Scorecard | null;

  savedAt: string;
}

function storageKey(matchId: string) {
  return `krikbuzz:offline:v1:${matchId}`;
}

export function readOfflineScorecard(
  matchId = "demo"
): OfflineScorecard | null {
  try {
    const raw = localStorage.getItem(
      storageKey(matchId)
    );

    if (!raw) {
      return null;
    }

    const data = JSON.parse(
      raw
    ) as OfflineScorecard;

    if (
      data.version !== 1 ||
      data.match?.id !== matchId ||
      !Number.isSafeInteger(
        data.match.lastSeq
      ) ||
      typeof data.savedAt !== "string" ||
      !Number.isFinite(
        Date.parse(data.savedAt)
      )
    ) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

export function saveOfflineScorecard(
  match: MatchSnapshot,
  scorecard: Scorecard | null
) {
  try {
    const previous =
      readOfflineScorecard(match.id);

    if (
      previous &&
      previous.match.lastSeq >
        match.lastSeq
    ) {
      return;
    }

    const validScorecard =
      scorecard?.cycle ===
      match.currentCycle
        ? scorecard
        : null;

    const data: OfflineScorecard = {
      version: 1,
      match,

      scorecard:
        validScorecard ||
        (
          previous?.scorecard?.cycle ===
          match.currentCycle
            ? previous.scorecard
            : null
        ),

      savedAt: new Date().toISOString(),
    };

    localStorage.setItem(
      storageKey(match.id),
      JSON.stringify(data)
    );
  } catch (error) {
    console.warn(
      "[Offline] Unable to save scorecard",
      error
    );
  }
}

export function clearOfflineScorecard(
  matchId = "demo"
) {
  try {
    localStorage.removeItem(
      storageKey(matchId)
    );
  } catch {
    // Storage may be unavailable.
  }
}