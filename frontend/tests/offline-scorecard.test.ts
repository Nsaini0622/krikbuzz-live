import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import type {
  MatchSnapshot,
} from "../src/types/match";

import {
  readOfflineScorecard,
  saveOfflineScorecard,
  clearOfflineScorecard,
} from "../src/utils/offline-scorecard";

function createMatch(
  seq: number
): MatchSnapshot {
  return {
    id: "demo",
    name: "India vs Australia",
    teamA: "India",
    teamB: "Australia",

    battingTeam: "India",
    bowlingTeam: "Australia",

    status: "LIVE",

    currentCycle: 1,
    innings: 1,

    lastSeq: seq,

    runs: 100,
    wickets: 2,
    legalBalls: 60,

    overs: "10.0",
    runRate: 10,

    target: null,
    requiredRunRate: null,

    freeHit: false,
    lastResult: null,
  };
}

describe(
  "Offline scorecard storage",
  () => {
    beforeEach(() => {
      const data =
        new Map<string, string>();

      vi.stubGlobal(
        "localStorage",
        {
          getItem: (key: string) =>
            data.get(key) ?? null,

          setItem: (
            key: string,
            value: string
          ) => {
            data.set(key, value);
          },

          removeItem: (key: string) => {
            data.delete(key);
          },
        }
      );
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("returns null without saved data", () => {
      expect(
        readOfflineScorecard()
      ).toBeNull();
    });

    it("saves a match snapshot", () => {
      saveOfflineScorecard(
        createMatch(10),
        null
      );

      expect(
        readOfflineScorecard()
          ?.match.lastSeq
      ).toBe(10);
    });

    it("preserves newer sequences", () => {
      saveOfflineScorecard(
        createMatch(20),
        null
      );

      saveOfflineScorecard(
        createMatch(10),
        null
      );

      expect(
        readOfflineScorecard()
          ?.match.lastSeq
      ).toBe(20);
    });

    it("updates to a newer sequence", () => {
      saveOfflineScorecard(
        createMatch(10),
        null
      );

      saveOfflineScorecard(
        createMatch(11),
        null
      );

      expect(
        readOfflineScorecard()
          ?.match.lastSeq
      ).toBe(11);
    });

    it("rejects corrupt JSON", () => {
      localStorage.setItem(
        "krikbuzz:offline:v1:demo",
        "{invalid"
      );

      expect(
        readOfflineScorecard()
      ).toBeNull();
    });

    it("clears saved scorecard", () => {
      saveOfflineScorecard(
        createMatch(10),
        null
      );

      clearOfflineScorecard();

      expect(
        readOfflineScorecard()
      ).toBeNull();
    });
  }
);