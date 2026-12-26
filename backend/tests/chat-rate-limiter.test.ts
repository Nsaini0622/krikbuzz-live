import {
  describe,
  it,
  expect,
  beforeEach,
} from "vitest";

import {
  ChatRateLimiter,
} from "../src/chat/chat-rate-limiter";

describe("Chat rate limiter", () => {
  let now: number;

  let limiter: ChatRateLimiter;

  beforeEach(() => {
    now = 0;

    limiter = new ChatRateLimiter(
      5,
      10_000,
      () => now
    );
  });

  it("allows five messages", () => {
    for (let i = 0; i < 5; i++) {
      expect(() =>
        limiter.consume("fan-1")
      ).not.toThrow();
    }
  });

  it("rejects the sixth attempt", () => {
    for (let i = 0; i < 5; i++) {
      limiter.consume("fan-1");
    }

    expect(() =>
      limiter.consume("fan-1")
    ).toThrow("Too many messages");
  });

  it("isolates different users", () => {
    for (let i = 0; i < 5; i++) {
      limiter.consume("fan-1");
    }

    expect(() =>
      limiter.consume("fan-2")
    ).not.toThrow();
  });

  it("allows messages after expiry", () => {
    for (let i = 0; i < 5; i++) {
      limiter.consume("fan-1");
    }

    now = 10_000;

    expect(() =>
      limiter.consume("fan-1")
    ).not.toThrow();
  });

  it("uses a sliding window", () => {
    limiter.consume("fan-1");

    now = 5000;

    for (let i = 0; i < 4; i++) {
      limiter.consume("fan-1");
    }

    now = 10_000;

    expect(() =>
      limiter.consume("fan-1")
    ).not.toThrow();

    expect(() =>
      limiter.consume("fan-1")
    ).toThrow();
  });

  it("cleans expired attempts", () => {
    limiter.consume("fan-1");

    now = 20_000;

    limiter.cleanup();

    expect(() =>
      limiter.consume("fan-1")
    ).not.toThrow();
  });

  it("can reset its state", () => {
    for (let i = 0; i < 5; i++) {
      limiter.consume("fan-1");
    }

    limiter.reset();

    expect(() =>
      limiter.consume("fan-1")
    ).not.toThrow();
  });
});