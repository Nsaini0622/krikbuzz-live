import webpush from "web-push";

import {
  env,
} from "../config/env";

import {
  prisma,
} from "../config/database";

import {
  isAllowedPushEndpoint,
} from "./push.validator";

interface PushSubscriptionDelegate {
  findMany(args: {
    where: {
      matchId: string;
      id?: { gt: string };
    };
    orderBy: { id: "asc" };
    take: number;
  }): Promise<Array<{
    id: string;
    endpoint: string;
    p256dh: string;
    auth: string;
  }>>;

  deleteMany(args: {
    where: { id: string };
  }): Promise<unknown>;
}

const pushSubscription = (
  prisma as unknown as {
    pushSubscription: PushSubscriptionDelegate;
  }
).pushSubscription;

export interface WicketNotification {
  title: string;
  body: string;
  tag: string;
  url: string;
}

export function configurePush() {
  if (!env.PUSH_ENABLED) {
    return;
  }

  if (
    !env.VAPID_SUBJECT ||
    !env.VAPID_PUBLIC_KEY ||
    !env.VAPID_PRIVATE_KEY
  ) {
    throw new Error(
      "Missing VAPID configuration"
    );
  }

  webpush.setVapidDetails(
    env.VAPID_SUBJECT,
    env.VAPID_PUBLIC_KEY,
    env.VAPID_PRIVATE_KEY
  );
}

export function createWicketPayload(
  ball: {
    seq: number;
    batter: string;
    dismissedPlayer?: string | null;
    battingTeam: string;
    scoreAfter: number;
    wicketsAfter: number;
  }
): WicketNotification {
  return {
    title: "🏏 WICKET!",

    body:
      `${ball.dismissedPlayer || ball.batter} ` +
      `is dismissed. ` +
      `${ball.battingTeam} ` +
      `${ball.scoreAfter}/${ball.wicketsAfter}.`,

    tag: `krikbuzz-wicket-${ball.seq}`,

    url: "/",
  };
}

export async function sendWicketNotification(
  ballId: string
) {
  if (!env.PUSH_ENABLED) {
    return;
  }

  const ball = await prisma.ball.findUnique({
    where: {
      id: ballId,
    },

    include: {
      batter: true,
      dismissedPlayer: true,
    },
  });

  if (!ball?.isWicket) {
    return;
  }

  // Do not send stale wicket alerts.
  if (
    Date.now() -
      ball.createdAt.getTime() >
    120000
  ) {
    return;
  }

  const payload = createWicketPayload({
    seq: ball.seq,
    batter: ball.batter.name,

    dismissedPlayer:
      ball.dismissedPlayer?.name,

    battingTeam: ball.batter.team,

    scoreAfter: ball.scoreAfter,
    wicketsAfter: ball.wicketsAfter,
  });

  let cursor: string | undefined;

  while (true) {
    const subscriptions =
      await pushSubscription.findMany({
        where: {
  matchId: ball.matchId,

  ...(cursor
    ? {
        id: {
          gt: cursor,
        },
      }
    : {}),
},

        orderBy: {
          id: "asc",
        },

        take: 100,

      
      });

    if (subscriptions.length === 0) {
      break;
    }

    // Capture next page boundary before cleanup.
    const nextCursor =
      subscriptions[
        subscriptions.length - 1
      ].id;

    for (
      let i = 0;
      i < subscriptions.length;
      i += 10
    ) {
      const batch =
        subscriptions.slice(i, i + 10);

      await Promise.allSettled(
        batch.map(async subscription => {
          if (
            !isAllowedPushEndpoint(
              subscription.endpoint
            )
          ) {
            return;
          }

          try {
            await webpush.sendNotification(
              {
                endpoint:
                  subscription.endpoint,

                keys: {
                  p256dh:
                    subscription.p256dh,

                  auth:
                    subscription.auth,
                },
              },

              JSON.stringify(payload),

              {
                TTL: 60,
                urgency: "high",
                timeout: 8000,
              }
            );
          } catch (error) {
            const statusCode =
              (
                error as {
                  statusCode?: number;
                }
              ).statusCode;

            if (
              statusCode === 404 ||
              statusCode === 410
            ) {
              await pushSubscription
                .deleteMany({
                  where: {
                    id: subscription.id,
                  },
                });

              return;
            }

            console.error(
              "[Push] Delivery failed",
              statusCode || "network_error"
            );
          }
        })
      );
    }

    if (subscriptions.length < 100) {
      break;
    }

    cursor = nextCursor;
  }
}