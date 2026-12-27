import {
  describe,
  it,
  expect,
  vi,
} from "vitest";

vi.mock("../src/config/env", () => ({
  env: {
    AI_API_KEY: "test-key",
    AI_MODEL: "test-model",
  },
}));

import {
  createModerator,
} from "../src/ai/moderation.service";

function mockResponse(content: string) {
  return new Response(
    JSON.stringify({
      choices: [
        {
          message: {
            content,
          },
        },
      ],
    }),
    {
      status: 200,
    }
  );
}

describe("AI moderation", () => {
  it("allows safe messages", async () => {
    const request = vi.fn().mockResolvedValue(
      mockResponse(
        JSON.stringify({
          allowed: true,
          category: "safe",
        })
      )
    );

    const moderate = createModerator(request);

    const result = await moderate(
      "What a brilliant six!"
    );

    expect(result.allowed).toBe(true);
  });

  it("rejects harassment", async () => {
    const request = vi.fn().mockResolvedValue(
      mockResponse(
        JSON.stringify({
          allowed: false,
          category: "harassment",
        })
      )
    );

    const moderate = createModerator(request);

    const result = await moderate(
      "Test abusive message"
    );

    expect(result.allowed).toBe(false);
  });

  it("fails closed on malformed JSON", async () => {
    const request = vi.fn().mockResolvedValue(
      mockResponse("invalid-json")
    );

    const moderate = createModerator(request);

    await expect(
      moderate("Hello")
    ).rejects.toMatchObject({
      status: 503,
    });
  });

  it("fails closed on provider error", async () => {
    const request = vi.fn().mockResolvedValue(
      new Response("", {
        status: 429,
      })
    );

    const moderate = createModerator(request);

    await expect(
      moderate("Hello")
    ).rejects.toMatchObject({
      status: 503,
    });
  });

  it("rejects inconsistent classification", async () => {
    const request = vi.fn().mockResolvedValue(
      mockResponse(
        JSON.stringify({
          allowed: true,
          category: "hate",
        })
      )
    );

    const moderate = createModerator(request);

    await expect(
      moderate("Hello")
    ).rejects.toMatchObject({
      status: 503,
    });
  });

  it("fails closed on network failure", async () => {
    const request = vi.fn().mockRejectedValue(
      new Error("Network unavailable")
    );

    const moderate = createModerator(request);

    await expect(
      moderate("Hello")
    ).rejects.toMatchObject({
      status: 503,
    });
  });
});