-- AlterTable
ALTER TABLE "League" ADD COLUMN "scoringPeriodDates" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "Team" ADD COLUMN "logoUrl" TEXT;
