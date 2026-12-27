import {
  describe,
  it,
  expect,
} from "vitest";

import {
  buildGroundedAnswer,
  fallbackAnswer,
  UNKNOWN_ANSWER,
} from "../src/ai/ask.service";

import type {
  MatchFact,
} from "../src/ai/match-context.service";

const facts: MatchFact[] = [
  {
    id: "score",
    topic: "score",
    text: "India is 108/2 after 12.4 overs.",
  },
  {
    id: "run_rate",
    topic: "run rate",
    text: "The current run rate is 8.53.",
  },
  {
    id: "top_scorer",
    topic: "top scorer",
    text: "Virat Kohli has 42 runs.",
  },
];

describe("Grounded match answers", () => {
  it("uses a verified score fact", () => {
    expect(
      buildGroundedAnswer(facts, {
        factIds: ["score"],
      })
    ).toBe(facts[0].text);
  });

  it("combines verified facts", () => {
    expect(
      buildGroundedAnswer(facts, {
        factIds: ["score", "run_rate"],
      })
    ).toBe(
      `${facts[0].text} ${facts[1].text}`
    );
  });

  it("rejects invented fact IDs", () => {
    expect(
      buildGroundedAnswer(facts, {
        factIds: ["fake_score"],
      })
    ).toBeNull();
  });

  it("rejects mixed valid and invalid facts", () => {
    expect(
      buildGroundedAnswer(facts, {
        factIds: ["score", "fake"],
      })
    ).toBeNull();
  });

  it("refuses unavailable information", () => {
    expect(
      buildGroundedAnswer(facts, {
        factIds: [],
      })
    ).toBe(UNKNOWN_ANSWER);
  });

  it("removes duplicate facts", () => {
    expect(
      buildGroundedAnswer(facts, {
        factIds: ["score", "score"],
      })
    ).toBe(facts[0].text);
  });

  it("rejects unrestricted AI answers", () => {
    expect(
      buildGroundedAnswer(facts, {
        answer: "Australia has 500 runs",
      })
    ).toBeNull();
  });

  it("supports fallback score questions", () => {
    expect(
      fallbackAnswer(
        "What is the current score?",
        facts
      )
    ).toBe(facts[0].text);
  });

  it("supports fallback top scorer questions", () => {
    expect(
      fallbackAnswer(
        "Who is the top scorer?",
        facts
      )
    ).toBe(facts[2].text);
  });

  it("refuses unrelated questions", () => {
    expect(
      fallbackAnswer(
        "What is the weather?",
        facts
      )
    ).toBe(UNKNOWN_ANSWER);
  });
});