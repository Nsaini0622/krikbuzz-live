import {
  describe,
  it,
  expect,
  vi,
} from "vitest";

import {
  BackgroundQueue,
} from "../src/ai/ai-queue";

describe("Background AI queue", () => {
  it("does not block the caller", async () => {
    const queue = new BackgroundQueue(1);

    let finished = false;

    const accepted = queue.enqueue(
      async () => {
        await new Promise<void>(resolve =>
          setTimeout(resolve, 50)
        );

        finished = true;
      }
    );

    expect(accepted).toBe(true);
    expect(finished).toBe(false);

    await vi.waitFor(() => {
      expect(finished).toBe(true);
    });
  });

  it("limits concurrent jobs", async () => {
    const queue = new BackgroundQueue(2);

    let running = 0;
    let maximum = 0;
    let completed = 0;

    for (let i = 0; i < 6; i++) {
      queue.enqueue(async () => {
        running++;
        maximum = Math.max(
          maximum,
          running
        );

        await new Promise<void>(resolve =>
          setTimeout(resolve, 20)
        );

        running--;
        completed++;
      });
    }

    await vi.waitFor(() => {
      expect(completed).toBe(6);
    });

    expect(maximum).toBeLessThanOrEqual(2);
  });

  it("rejects jobs when queue is full", async () => {
    const queue = new BackgroundQueue(1, 1);

    let release!: () => void;

    const blocked = new Promise<void>(
      resolve => {
        release = resolve;
      }
    );

    expect(
      queue.enqueue(async () => {
        await blocked;
      })
    ).toBe(true);

    expect(
      queue.enqueue(async () => {})
    ).toBe(true);

    expect(
      queue.enqueue(async () => {})
    ).toBe(false);

    release();

    await vi.waitFor(() => {
      expect(queue.active).toBe(0);
    });
  });

  it("continues after a failed job", async () => {
    const queue = new BackgroundQueue(1);

    let completed = false;

    const spy = vi.spyOn(
      console,
      "error"
    ).mockImplementation(() => {});

    try {
      queue.enqueue(async () => {
        throw new Error("AI failure");
      });

      queue.enqueue(async () => {
        completed = true;
      });

      await vi.waitFor(() => {
        expect(completed).toBe(true);
      });
    } finally {
      spy.mockRestore();
    }
  });
});