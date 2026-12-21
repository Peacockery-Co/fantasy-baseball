-- CreateTable
CREATE TABLE "DraftManager" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "espnTeamId" INTEGER,
    "managerId" TEXT,

    CONSTRAINT "DraftManager_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Draft" (
    "id" TEXT NOT NULL,
    "season" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "rounds" INTEGER NOT NULL DEFAULT 26,
    "teams" INTEGER NOT NULL DEFAULT 12,
    "version" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Draft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DraftOrder" (
    "draftId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "managerId" TEXT NOT NULL,

    CONSTRAINT "DraftOrder_pkey" PRIMARY KEY ("draftId","position")
);

-- CreateTable
CREATE TABLE "DraftSlot" (
    "id" TEXT NOT NULL,
    "draftId" TEXT NOT NULL,
    "round" INTEGER NOT NULL,
    "pickInRound" INTEGER NOT NULL,
    "overall" INTEGER NOT NULL,
    "originalManagerId" TEXT NOT NULL,
    "currentManagerId" TEXT NOT NULL,
    "skippedAt" TIMESTAMP(3),

    CONSTRAINT "DraftSlot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Player" (
    "id" TEXT NOT NULL,
    "mlbId" INTEGER,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "mlbTeam" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Player_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Selection" (
    "id" TEXT NOT NULL,
    "draftId" TEXT NOT NULL,
    "slotId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "isKeeper" BOOLEAN NOT NULL DEFAULT false,
    "enteredByUserId" TEXT,
    "enteredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "clientId" TEXT,

    CONSTRAINT "Selection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PickTrade" (
    "id" TEXT NOT NULL,
    "draftId" TEXT NOT NULL,
    "boardId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "teams" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PickTrade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PickTradeMove" (
    "id" TEXT NOT NULL,
    "tradeId" TEXT NOT NULL,
    "slotId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "fromManagerId" TEXT NOT NULL,
    "toManagerId" TEXT NOT NULL,

    CONSTRAINT "PickTradeMove_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DraftRole" (
    "draftId" TEXT NOT NULL,
    "managerId" TEXT NOT NULL,
    "role" TEXT NOT NULL,

    CONSTRAINT "DraftRole_pkey" PRIMARY KEY ("draftId","managerId")
);

-- CreateTable
CREATE TABLE "DraftEvent" (
    "id" TEXT NOT NULL,
    "draftId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "userId" TEXT,
    "actor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DraftEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DraftManager_name_key" ON "DraftManager"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Draft_season_key" ON "Draft"("season");

-- CreateIndex
CREATE INDEX "DraftSlot_draftId_idx" ON "DraftSlot"("draftId");

-- CreateIndex
CREATE UNIQUE INDEX "DraftSlot_draftId_overall_key" ON "DraftSlot"("draftId", "overall");

-- CreateIndex
CREATE UNIQUE INDEX "Player_mlbId_key" ON "Player"("mlbId");

-- CreateIndex
CREATE UNIQUE INDEX "Player_fullName_key" ON "Player"("fullName");

-- CreateIndex
CREATE UNIQUE INDEX "Selection_slotId_key" ON "Selection"("slotId");

-- CreateIndex
CREATE UNIQUE INDEX "Selection_clientId_key" ON "Selection"("clientId");

-- CreateIndex
CREATE UNIQUE INDEX "Selection_draftId_playerId_key" ON "Selection"("draftId", "playerId");

-- CreateIndex
CREATE UNIQUE INDEX "PickTrade_draftId_boardId_key" ON "PickTrade"("draftId", "boardId");

-- CreateIndex
CREATE INDEX "PickTradeMove_slotId_idx" ON "PickTradeMove"("slotId");

-- CreateIndex
CREATE INDEX "DraftEvent_draftId_createdAt_idx" ON "DraftEvent"("draftId", "createdAt");

-- AddForeignKey
ALTER TABLE "DraftManager" ADD CONSTRAINT "DraftManager_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "Manager"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DraftOrder" ADD CONSTRAINT "DraftOrder_draftId_fkey" FOREIGN KEY ("draftId") REFERENCES "Draft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DraftOrder" ADD CONSTRAINT "DraftOrder_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "DraftManager"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DraftSlot" ADD CONSTRAINT "DraftSlot_draftId_fkey" FOREIGN KEY ("draftId") REFERENCES "Draft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DraftSlot" ADD CONSTRAINT "DraftSlot_originalManagerId_fkey" FOREIGN KEY ("originalManagerId") REFERENCES "DraftManager"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DraftSlot" ADD CONSTRAINT "DraftSlot_currentManagerId_fkey" FOREIGN KEY ("currentManagerId") REFERENCES "DraftManager"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Selection" ADD CONSTRAINT "Selection_draftId_fkey" FOREIGN KEY ("draftId") REFERENCES "Draft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Selection" ADD CONSTRAINT "Selection_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "DraftSlot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Selection" ADD CONSTRAINT "Selection_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PickTrade" ADD CONSTRAINT "PickTrade_draftId_fkey" FOREIGN KEY ("draftId") REFERENCES "Draft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PickTradeMove" ADD CONSTRAINT "PickTradeMove_tradeId_fkey" FOREIGN KEY ("tradeId") REFERENCES "PickTrade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PickTradeMove" ADD CONSTRAINT "PickTradeMove_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "DraftSlot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PickTradeMove" ADD CONSTRAINT "PickTradeMove_fromManagerId_fkey" FOREIGN KEY ("fromManagerId") REFERENCES "DraftManager"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PickTradeMove" ADD CONSTRAINT "PickTradeMove_toManagerId_fkey" FOREIGN KEY ("toManagerId") REFERENCES "DraftManager"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DraftRole" ADD CONSTRAINT "DraftRole_draftId_fkey" FOREIGN KEY ("draftId") REFERENCES "Draft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DraftRole" ADD CONSTRAINT "DraftRole_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "Manager"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DraftEvent" ADD CONSTRAINT "DraftEvent_draftId_fkey" FOREIGN KEY ("draftId") REFERENCES "Draft"("id") ON DELETE CASCADE ON UPDATE CASCADE;
