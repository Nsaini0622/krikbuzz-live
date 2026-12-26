import {
  describe,
  it,
  expect,
} from "vitest";

import {
  mergeChatMessages,
} from "../src/hooks/useChat";

import type {
  ChatMessage,
} from "../src/types/chat";

function message(
  id: string,
  second: number
): ChatMessage {
  return {
    id,
    matchId: "demo",
    text: `Message ${id}`,
    user: {
      id: "fan-1",
      name: "Fan",
    },
    createdAt: new Date(
      Date.UTC(
        2026,
        11,
        25,
        12,
        0,
        second
      )
    ).toISOString(),
  };
}

describe("Chat message merging", () => {
  it("adds incoming messages", () => {
    const result = mergeChatMessages(
      [message("a", 1)],
      [message("b", 2)]
    );

    expect(result).toHaveLength(2);
  });

  it("removes duplicate messages", () => {
    const first = message("a", 1);

    const result = mergeChatMessages(
      [first],
      [first]
    );

    expect(result).toHaveLength(1);
  });

  it("sorts messages chronologically", () => {
    const result = mergeChatMessages(
      [message("b", 2)],
      [message("a", 1)]
    );

    expect(
      result.map((item) => item.id)
    ).toEqual(["a", "b"]);
  });

  it("handles reconnect history overlap", () => {
    const result = mergeChatMessages(
      [
        message("a", 1),
        message("b", 2),
      ],
      [
        message("b", 2),
        message("c", 3),
      ]
    );

    expect(
      result.map((item) => item.id)
    ).toEqual(["a", "b", "c"]);
  });

  it("handles identical timestamps consistently", () => {
    const result = mergeChatMessages(
      [message("b", 1)],
      [message("a", 1)]
    );

    expect(
      result.map((item) => item.id)
    ).toEqual(["a", "b"]);
  });
});