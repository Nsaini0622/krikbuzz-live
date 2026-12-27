import { z } from "zod";

export const askQuestionSchema = z.object({
  question: z.string()
    .trim()
    .min(3, "Question is too short")
    .max(300, "Question is too long")
    .refine(
      value =>
        !/[\u0000-\u001F\u007F-\u009F]/.test(value),
      "Invalid characters in question"
    ),
}).strict();

export type AskQuestionInput =
  z.infer<typeof askQuestionSchema>;