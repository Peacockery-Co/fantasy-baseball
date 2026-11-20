-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "League" (
    "id" TEXT NOT NULL,
    "espnLeagueId" INTEGER NOT NULL,
    "season" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "scoringType" TEXT NOT NULL,
    "isPublic" BOOLEAN NOT NULL,
    "size" INTEGER NOT NULL,
    "dataSource" TEXT NOT NULL DEFAULT 'espn',
    "currentMatchupPeriod" INTEGER NOT NULL,
    "latestScoringPeriod" INTEGER NOT NULL,
    "scoringPeriodId" INTEGER NOT NULL,
    "matchupPeriodCount" INTEGER NOT NULL,
    "scoringItems" JSONB NOT NULL,
    "divisions" JSONB NOT NULL,
    "credentialPayload" TEXT,
    "syncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "League_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Team" (
    "id" TEXT NOT NULL,
    "leagueId" TEXT NOT NULL,
    "espnTeamId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "abbrev" TEXT NOT NULL,
    "ownerName" TEXT NOT NULL,
    "divisionId" INTEGER,
    "divisionName" TEXT,
    "wins" INTEGER NOT NULL,
    "losses" INTEGER NOT NULL,
    "ties" INTEGER NOT NULL,
    "pointsFor" DOUBLE PRECISION NOT NULL,
    "pointsAgainst" DOUBLE PRECISION NOT NULL,
    "percentage" DOUBLE PRECISION NOT NULL,
    "gamesBack" DOUBLE PRECISION NOT NULL,
    "streak" TEXT NOT NULL,
    "playoffSeed" INTEGER,
    "waiverRank" INTEGER,
    "rankCalculatedFinal" INTEGER,
    "seasonPoints" DOUBLE PRECISION NOT NULL,
    "valuesByStat" JSONB NOT NULL,

    CONSTRAINT "Team_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RosterEntry" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "espnPlayerId" INTEGER NOT NULL,
    "fullName" TEXT NOT NULL,
    "lineupSlotId" INTEGER NOT NULL,
    "slotLabel" TEXT NOT NULL,
    "positionLabel" TEXT NOT NULL,
    "proTeamId" INTEGER NOT NULL,
    "proTeamAbbrev" TEXT NOT NULL,
    "eligibleSlots" JSONB NOT NULL,
    "injuryStatus" TEXT NOT NULL,
    "acquisitionType" TEXT,
    "seasonStats" JSONB NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "RosterEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Matchup" (
    "id" TEXT NOT NULL,
    "leagueId" TEXT NOT NULL,
    "espnMatchupId" INTEGER NOT NULL,
    "matchupPeriodId" INTEGER NOT NULL,
    "winner" TEXT NOT NULL,
    "playoffTierType" TEXT,
    "homeTeamEspnId" INTEGER NOT NULL,
    "awayTeamEspnId" INTEGER,
    "homeTotalPoints" DOUBLE PRECISION NOT NULL,
    "awayTotalPoints" DOUBLE PRECISION NOT NULL,
    "homeCategoryWins" INTEGER NOT NULL,
    "homeCategoryLosses" INTEGER NOT NULL,
    "homeCategoryTies" INTEGER NOT NULL,
    "awayCategoryWins" INTEGER NOT NULL,
    "awayCategoryLosses" INTEGER NOT NULL,
    "awayCategoryTies" INTEGER NOT NULL,
    "homeScoreByStat" JSONB NOT NULL,
    "awayScoreByStat" JSONB NOT NULL,
    "homePointsByPeriod" JSONB NOT NULL,
    "awayPointsByPeriod" JSONB NOT NULL,

    CONSTRAINT "Matchup_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "League_espnLeagueId_season_key" ON "League"("espnLeagueId", "season");

-- CreateIndex
CREATE INDEX "Team_leagueId_idx" ON "Team"("leagueId");

-- CreateIndex
CREATE UNIQUE INDEX "Team_leagueId_espnTeamId_key" ON "Team"("leagueId", "espnTeamId");

-- CreateIndex
CREATE INDEX "RosterEntry_teamId_idx" ON "RosterEntry"("teamId");

-- CreateIndex
CREATE UNIQUE INDEX "RosterEntry_teamId_espnPlayerId_key" ON "RosterEntry"("teamId", "espnPlayerId");

-- CreateIndex
CREATE INDEX "Matchup_leagueId_matchupPeriodId_idx" ON "Matchup"("leagueId", "matchupPeriodId");

-- CreateIndex
CREATE UNIQUE INDEX "Matchup_leagueId_espnMatchupId_key" ON "Matchup"("leagueId", "espnMatchupId");

-- AddForeignKey
ALTER TABLE "Team" ADD CONSTRAINT "Team_leagueId_fkey" FOREIGN KEY ("leagueId") REFERENCES "League"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RosterEntry" ADD CONSTRAINT "RosterEntry_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Matchup" ADD CONSTRAINT "Matchup_leagueId_fkey" FOREIGN KEY ("leagueId") REFERENCES "League"("id") ON DELETE CASCADE ON UPDATE CASCADE;

