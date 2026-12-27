-- AlterTable
ALTER TABLE "Ball" ADD COLUMN     "freeHitAfter" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "freeHitBefore" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Innings" ADD COLUMN     "freeHit" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "nextBatterIndex" INTEGER NOT NULL DEFAULT 2,
ADD COLUMN     "nonStrikerIndex" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "strikerIndex" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "lastResult" TEXT;
