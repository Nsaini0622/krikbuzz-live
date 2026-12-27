import { z } from "zod";

export const chatMessageSchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(1, "Message cannot be empty")
      .max(300, "Message cannot exceed 300 characters")
      .refine(
        (value) =>
          !/[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/u.test(
            value
          ),
        "Message contains unsupported control characters"
      ),
  })
  .strict();

export type ChatMessageInput = z.infer<
  typeof chatMessageSchema
>;