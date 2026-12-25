import { z } from "zod";

export const predictionSchema = z.object({
  cycle: z.number().int().positive().optional(),

  innings: z.number().int().min(1).max(2),

  over: z.number().int().min(1).max(20),

  bucket: z.enum([
    "0-5",
    "6-10",
    "11+",
  ]),
}).strict();

export type PredictionInput = z.infer<
  typeof predictionSchema
>;