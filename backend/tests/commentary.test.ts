import {
  describe,
  it,
  expect,
} from "vitest";

import {
  createFallbackCommentary,
  getCommentaryOptions,
  selectCommentary,
  type CommentaryFacts,
} from "../src/ai/commentary.rules";

const base: CommentaryFacts = {
  batter: "Virat Kohli",
  bowler: "Mitchell Starc",
  batterRuns: 0,
  extraRuns: 0,
  totalRuns: 0,
  extraType: "NONE",
  isWicket: false,
  wicketType: null,
  scoreAfter: 50,
  wicketsAfter: 1,
};

describe("Commentary rules", () => {
  it("creates dot ball commentary", () => {
    expect(
      createFallbackCommentary(base)
    ).toContain("Dot ball");
  });

  it("creates single commentary", () => {
    expect(
      createFallbackCommentary({
        ...base,
        batterRuns: 1,
        totalRuns: 1,
      })
    ).toContain("single");
  });

  it("creates four commentary", () => {
    expect(
      createFallbackCommentary({
        ...base,
        batterRuns: 4,
        totalRuns: 4,
      })
    ).toContain("FOUR");
  });

  it("creates six commentary", () => {
    expect(
      createFallbackCommentary({
        ...base,
        batterRuns: 6,
        totalRuns: 6,
      })
    ).toContain("SIX");
  });

  it("creates wicket commentary", () => {
    expect(
      createFallbackCommentary({
        ...base,
        isWicket: true,
        wicketType: "Bowled",
      })
    ).toContain("WICKET");
  });

  it("creates wide commentary", () => {
    expect(
      createFallbackCommentary({
        ...base,
        extraType: "WIDE",
        extraRuns: 1,
        totalRuns: 1,
      })
    ).toContain("Wide");
  });

  it("creates no-ball commentary", () => {
    expect(
      createFallbackCommentary({
        ...base,
        extraType: "NO_BALL",
        extraRuns: 1,
        totalRuns: 1,
      })
    ).toContain("No-ball");
  });

  it("includes verified score", () => {
    expect(
      createFallbackCommentary(base)
    ).toContain("50/1");
  });

  it("accepts a valid AI option", () => {
    const options =
      getCommentaryOptions(base);

    expect(
      selectCommentary(options, {
        option: 1,
      })
    ).toBe(options[1]);
  });

  it("rejects an invalid index", () => {
    expect(
      selectCommentary(["Verified"], {
        option: 100,
      })
    ).toBeNull();
  });

  it("rejects arbitrary AI text", () => {
    expect(
      selectCommentary(["Verified"], {
        commentary: "Invented score",
      })
    ).toBeNull();
  });

  it("rejects malformed AI output", () => {
    expect(
      selectCommentary(["Verified"], null)
    ).toBeNull();
  });
});