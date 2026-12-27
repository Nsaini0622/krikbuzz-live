import {
  describe,
  it,
  expect,
} from "vitest";

import {
  isAllowedPushEndpoint,
  pushSubscriptionSchema,
} from "../src/notifications/push.validator";

import {
  createWicketPayload,
} from "../src/notifications/push.service";

describe(
  "Push endpoint validation",
  () => {
    it("accepts Google push endpoints", () => {
      expect(
        isAllowedPushEndpoint(
          "https://fcm.googleapis.com/fcm/send/test"
        )
      ).toBe(true);
    });

    it("rejects HTTP endpoints", () => {
      expect(
        isAllowedPushEndpoint(
          "http://fcm.googleapis.com/test"
        )
      ).toBe(false);
    });

    it("rejects localhost", () => {
      expect(
        isAllowedPushEndpoint(
          "https://localhost/test"
        )
      ).toBe(false);
    });

    it("rejects private IP addresses", () => {
      expect(
        isAllowedPushEndpoint(
          "https://127.0.0.1/test"
        )
      ).toBe(false);
    });

    it("rejects misleading hostnames", () => {
      expect(
        isAllowedPushEndpoint(
          "https://fcm.googleapis.com.example.org/test"
        )
      ).toBe(false);
    });

    it("rejects embedded credentials", () => {
      expect(
        isAllowedPushEndpoint(
          "https://user:password@fcm.googleapis.com/test"
        )
      ).toBe(false);
    });

    it("rejects invalid encryption keys", () => {
      const result =
        pushSubscriptionSchema.safeParse({
          endpoint:
            "https://fcm.googleapis.com/test",

          keys: {
            p256dh: "invalid",
            auth: "invalid",
          },
        });

      expect(result.success).toBe(false);
    });

    it("accepts correctly sized keys", () => {
      const result =
        pushSubscriptionSchema.safeParse({
          endpoint:
            "https://fcm.googleapis.com/test",

          keys: {
            p256dh:
              Buffer.alloc(65)
                .toString("base64url"),

            auth:
              Buffer.alloc(16)
                .toString("base64url"),
          },
        });

      expect(result.success).toBe(true);
    });
  }
);

describe(
  "Wicket notification payload",
  () => {
    const ball = {
      seq: 125,
      batter: "Virat Kohli",
      battingTeam: "India",
      scoreAfter: 156,
      wicketsAfter: 5,
    };

    it("includes the dismissed batter", () => {
      const payload =
        createWicketPayload(ball);

      expect(payload.body)
        .toContain("Virat Kohli");
    });

    it("includes the correct score", () => {
      const payload =
        createWicketPayload(ball);

      expect(payload.body)
        .toContain("156/5");
    });

    it("uses a sequence-specific tag", () => {
      const payload =
        createWicketPayload(ball);

      expect(payload.tag)
        .toBe("krikbuzz-wicket-125");
    });

    it("uses the actual dismissed player", () => {
      const payload =
        createWicketPayload({
          ...ball,
          dismissedPlayer:
            "Hardik Pandya",
        });

      expect(payload.body)
        .toContain("Hardik Pandya");
    });
  }
);