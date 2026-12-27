import { ExtraType } from "@prisma/client";

export interface Delivery {
  batterRuns: number;
  extraRuns: number;
  completedRuns: number;
  extraType: ExtraType;
  isLegal: boolean;
  isWicket: boolean;
  wicketType: string | null;
}

export function generateDelivery(
  freeHit: boolean,
  random: () => number = Math.random
): Delivery {
  const roll = random();

  const delivery: Delivery = {
    batterRuns: 0,
    extraRuns: 0,
    completedRuns: 0,
    extraType: ExtraType.NONE,
    isLegal: true,
    isWicket: false,
    wicketType: null,
  };

  // Wide: 3%
  if (roll < 0.03) {
    return {
      ...delivery,
      extraType: ExtraType.WIDE,
      extraRuns: 1,
      isLegal: false,
    };
  }

  // No-ball: 2%
  if (roll < 0.05) {
    return {
      ...delivery,
      extraType: ExtraType.NO_BALL,
      extraRuns: 1,
      isLegal: false,
    };
  }

  // Bye: 1%
  if (roll < 0.06) {
    return {
      ...delivery,
      extraType: ExtraType.BYE,
      extraRuns: 1,
      completedRuns: 1,
    };
  }

  // Leg bye: 1%
  if (roll < 0.07) {
    return {
      ...delivery,
      extraType: ExtraType.LEG_BYE,
      extraRuns: 1,
      completedRuns: 1,
    };
  }

  // Wicket: 5%, unless free hit
  if (roll < 0.12) {
    if (freeHit) return delivery;

    const wicketTypes = [
      "Bowled",
      "Caught",
      "LBW",
    ];

    return {
      ...delivery,
      isWicket: true,
      wicketType:
        wicketTypes[
          Math.floor(random() * wicketTypes.length)
        ],
    };
  }

  let runs = 0;

  if (roll < 0.37) runs = 0;
  else if (roll < 0.72) runs = 1;
  else if (roll < 0.82) runs = 2;
  else if (roll < 0.84) runs = 3;
  else if (roll < 0.95) runs = 4;
  else runs = 6;

  return {
    ...delivery,
    batterRuns: runs,
    completedRuns: runs,
  };
}