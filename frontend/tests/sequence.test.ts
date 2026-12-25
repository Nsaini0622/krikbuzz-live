import { describe, expect, it } from "vitest";
import { checkSequence } from "../src/utils/sequence";

describe("Sequence validation", () => {
  it("accepts the first ball", () => {
    expect(checkSequence(0, 1)).toBe("next");
  });

  it("accepts the next ball", () => {
    expect(checkSequence(100, 101)).toBe("next");
  });

  it("rejects duplicates", () => {
    expect(checkSequence(100, 100)).toBe("duplicate");
  });

  it("rejects old deliveries", () => {
    expect(checkSequence(100, 95)).toBe("duplicate");
  });

  it("detects missing balls", () => {
    expect(checkSequence(100, 105)).toBe("gap");
  });

  it("rejects negative sequences", () => {
    expect(checkSequence(100, -1)).toBe("invalid");
  });

  it("rejects decimal sequences", () => {
    expect(checkSequence(100, 101.5)).toBe("invalid");
  });

  it("rejects unsafe sequences", () => {
    expect(
      checkSequence(100, Number.MAX_SAFE_INTEGER + 1)
    ).toBe("invalid");
  });

  it("rejects NaN", () => {
    expect(checkSequence(100, NaN)).toBe("invalid");
  });
});