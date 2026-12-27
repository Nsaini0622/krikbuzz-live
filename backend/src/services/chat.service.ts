import { Prisma } from "@prisma/client";

import { prisma } from "../config/database";
import { ApiError } from "../utils/api-error";

import {
  consumeChatLimit,
} from "../chat/distributed-chat-limiter";

import {
  moderateChatMessage,
  type Moderator,
} from "../ai/moderation.service";

const chatInclude = {
  user: {
    select: {
      id: true,
      name: true,
    },
  },
} satisfies Prisma.ChatMessageInclude;

type ChatWithUser =
  Prisma.ChatMessageGetPayload<{
    include: typeof chatInclude;
  }>;

export function serializeChatMessage(
  message: ChatWithUser
) {
  return {
    id: message.id,
    matchId: message.matchId,
    text: message.text,

    user: {
      id: message.user.id,
      name: message.user.name,
    },

    createdAt: message.createdAt.toISOString(),
  };
}

export function createChatService(
  moderator: Moderator = moderateChatMessage
) {
  return async function sendChatMessage(
    userId: string,
    matchId: string,
    text: string
  ) {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
      },
    });

    if (!user) {
      throw new ApiError(401, "Unauthorized");
    }

    const match = await prisma.match.findUnique({
      where: {
        id: matchId,
      },
      select: {
        id: true,
      },
    });

    if (!match) {
      throw new ApiError(404, "Match not found");
    }

    await consumeChatLimit(userId);
    
    const moderation = await moderator(text);

    if (!moderation.allowed) {
      throw new ApiError(
        422,
        "Message rejected by community moderation"
      );
    }

    const message = await prisma.chatMessage.create({
      data: {
        userId,
        matchId,
        text,
      },

      include: chatInclude,
    });

    return serializeChatMessage(message);
  };
}

export const sendChatMessage =
  createChatService();

export async function getChatHistory(
  matchId: string,
  limit = 50,
  before?: string
) {
  const match = await prisma.match.findUnique({
    where: {
      id: matchId,
    },
    select: {
      id: true,
    },
  });

  if (!match) {
    throw new ApiError(404, "Match not found");
  }

  let cursorFilter:
    Prisma.ChatMessageWhereInput = {};

  if (before) {
    const cursor =
      await prisma.chatMessage.findFirst({
        where: {
          id: before,
          matchId,
        },
        select: {
          id: true,
          createdAt: true,
        },
      });

    if (!cursor) {
      throw new ApiError(
        400,
        "Invalid chat history cursor"
      );
    }

    cursorFilter = {
      OR: [
        {
          createdAt: {
            lt: cursor.createdAt,
          },
        },
        {
          createdAt: cursor.createdAt,
          id: {
            lt: cursor.id,
          },
        },
      ],
    };
  }

  const rows = await prisma.chatMessage.findMany({
    where: {
      matchId,
      ...cursorFilter,
    },

    orderBy: [
      { createdAt: "desc" },
      { id: "desc" },
    ],

    take: limit + 1,

    include: chatInclude,
  });

  const hasMore = rows.length > limit;

  const page = rows.slice(0, limit);

  return {
    messages: page
      .reverse()
      .map(serializeChatMessage),

    hasMore,

    nextCursor:
      hasMore && page.length > 0
        ? page[0].id
        : null,
  };
}