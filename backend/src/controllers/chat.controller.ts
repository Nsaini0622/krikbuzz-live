import type {
  Request,
  Response,
  NextFunction,
} from "express";


import { z } from "zod";

import { ApiError } from "../utils/api-error";

import {
  chatMessageSchema,
} from "../validators/chat.validator";

import {
  sendChatMessage,
  getChatHistory,
} from "../services/chat.service";

import {
  dispatchMatchEvent,
} from "../redis/event-bus";


const historyQuerySchema = z
  .object({
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .default(50),

    before: z.string().uuid().optional(),
  })
  .strict();

function getMatchId(req: Request): string {
  const id = req.params.id;

  if (typeof id !== "string" || !id) {
    throw new ApiError(400, "Invalid match ID");
  }

  return id;
}

export function createChatController(
  send = sendChatMessage,
  publish = dispatchMatchEvent
) {
  return async function postChat(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      if (!req.user) {
        throw new ApiError(401, "Unauthorized");
      }

      const matchId = getMatchId(req);

      const input = chatMessageSchema.parse(
        req.body
      );

      const message = await send(
        req.user.id,
        matchId,
        input.text
      );

      try {
        publish(matchId, {
          type: "chat_message",
          matchId,
          message,
        });
      } catch {
        console.error(
          "[Chat] Broadcast failed",
          message.id
        );
      }

      res.status(201).json({
        message,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const postChat =
  createChatController();

export async function chatHistory(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const matchId = getMatchId(req);

    const query = historyQuerySchema.parse(
      req.query
    );

    const history = await getChatHistory(
      matchId,
      query.limit,
      query.before
    );

    res.status(200).json(history);
  } catch (error) {
    next(error);
  }
}