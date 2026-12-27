import {
  describe,
  it,
  expect,
  afterAll,
} from "vitest";

import {
  randomUUID,
} from "node:crypto";

import {
  consumeRateLimit,
} from "../src/redis/rate-limiter";

import {
  disconnectRedis,
} from "../src/redis/client";

describe.skipIf(
  process.env.RUN_REDIS_TESTS !== "true"
)(
  "Distributed Redis rate limiter",
  () => {
    afterAll(async () => {
      await disconnectRedis();
    });

    it(
      "allows the first five requests",
      async () => {
        const key =
          `test:${randomUUID()}`;

        for (let i = 0; i < 5; i++) {
          const result =
            await consumeRateLimit(
              key,
              5,
              10000
            );

          expect(
            result.allowed
          ).toBe(true);
        }
      }
    );

    it(
      "rejects the sixth request",
      async () => {
        const key =
          `test:${randomUUID()}`;

        for (let i = 0; i < 5; i++) {
          await consumeRateLimit(
            key,
            5,
            10000
          );
        }

        const result =
          await consumeRateLimit(
            key,
            5,
            10000
          );

        expect(
          result.allowed
        ).toBe(false);

        expect(
          result.retryAfterMs
        ).toBeGreaterThan(0);
      }
    );

    it(
      "handles simultaneous requests atomically",
      async () => {
        const key =
          `test:${randomUUID()}`;

        const results =
          await Promise.all(
            Array.from(
              { length: 20 },
              () =>
                consumeRateLimit(
                  key,
                  5,
                  10000
                )
            )
          );

        expect(
          results.filter(
            result => result.allowed
          )
        ).toHaveLength(5);
      }
    );

    it(
      "keeps user limits independent",
      async () => {
        const keyA =
          `test:${randomUUID()}`;

        const keyB =
          `test:${randomUUID()}`;

        await consumeRateLimit(
          keyA,
          1,
          10000
        );

        const result =
          await consumeRateLimit(
            keyB,
            1,
            10000
          );

        expect(
          result.allowed
        ).toBe(true);
      }
    );

    it(
      "allows requests after the window expires",
      async () => {
        const key =
          `test:${randomUUID()}`;

        await consumeRateLimit(
          key,
          1,
          100
        );

        await new Promise(resolve =>
          setTimeout(resolve, 150)
        );

        const result =
          await consumeRateLimit(
            key,
            1,
            100
          );

        expect(
          result.allowed
        ).toBe(true);
      }
    );
  }
);