import { z } from "zod";

const allowedHosts = [
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
  "web.push.apple.com",
  "notify.windows.com",
];

export function isAllowedPushEndpoint(
  value: string
): boolean {
  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port
    ) {
      return false;
    }

    return allowedHosts.some(
      host =>
        url.hostname === host ||
        url.hostname.endsWith(
          `.${host}`
        )
    );
  } catch {
    return false;
  }
}

const endpointSchema = z
  .string()
  .max(2048)
  .url()
  .refine(
    isAllowedPushEndpoint,
    "Unsupported push service"
  );

const base64Url = /^[A-Za-z0-9_-]+$/;

export const pushSubscriptionSchema =
  z.object({
    endpoint: endpointSchema,

    keys: z.object({
      p256dh: z
        .string()
        .regex(base64Url)
        .refine(
          value =>
            Buffer.from(
              value,
              "base64url"
            ).length === 65
        ),

      auth: z
        .string()
        .regex(base64Url)
        .refine(
          value =>
            Buffer.from(
              value,
              "base64url"
            ).length === 16
        ),
    }).strict(),
  }).strict();

export const unsubscribeSchema =
  z.object({
    endpoint: endpointSchema,

    auth: z
      .string()
      .regex(base64Url)
      .max(100),
  }).strict();