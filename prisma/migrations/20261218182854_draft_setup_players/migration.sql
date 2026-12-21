-- DropIndex
DROP INDEX "Player_fullName_key";

-- AlterTable
ALTER TABLE "Player" ADD COLUMN     "manualEdit" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Selection" ADD COLUMN     "mlbTeam" TEXT,
ADD COLUMN     "position" TEXT;

-- Keep a completed pick's sticker position if the player pool is edited later.
UPDATE "Selection" AS s
SET "position" = p."position",
    "mlbTeam" = p."mlbTeam"
FROM "Player" AS p
WHERE s."playerId" = p."id"
  AND s."position" IS NULL;

-- CreateIndex
CREATE INDEX "Player_fullName_idx" ON "Player"("fullName");
