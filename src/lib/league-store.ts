import { Prisma } from "@prisma/client";
import { decryptCredentials, decodeEncryptionKey, encryptCredentials } from "./espn/credentials";
import type { EspnLeagueCredentials, ParsedLeague, ScoringItem } from "./espn/types";
import { prisma } from "./db";

function json(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

export async function persistParsedLeague(
  parsed: ParsedLeague,
  options: { credentials: EspnLeagueCredentials | null; dataSource: "espn" | "sample" },
): Promise<{ id: string }> {
  let credentialPayload: string | undefined;
  if (options.credentials) {
    const keyRaw = process.env.CREDENTIALS_ENCRYPTION_KEY;
    if (!keyRaw) {
      throw new Error("Set CREDENTIALS_ENCRYPTION_KEY before syncing a private league.");
    }
    credentialPayload = encryptCredentials(options.credentials, decodeEncryptionKey(keyRaw));
  }

  return prisma.$transaction(
    async (tx) => {
      const data = {
        name: parsed.name,
        scoringType: parsed.scoringType,
        isPublic: parsed.isPublic,
        size: parsed.size,
        dataSource: options.dataSource,
        currentMatchupPeriod: parsed.currentMatchupPeriod,
        latestScoringPeriod: parsed.latestScoringPeriod,
        scoringPeriodId: parsed.scoringPeriodId,
        matchupPeriodCount: parsed.matchupPeriodCount,
        scoringItems: json(parsed.scoringItems),
        divisions: json(parsed.divisions),
        scoringPeriodDates: json(parsed.scoringPeriodDates),
        syncedAt: new Date(),
      };

      const league = await tx.league.upsert({
        where: {
          espnLeagueId_season: {
            espnLeagueId: parsed.espnLeagueId,
            season: parsed.season,
          },
        },
        create: {
          espnLeagueId: parsed.espnLeagueId,
          season: parsed.season,
          ...data,
          credentialPayload: credentialPayload ?? null,
        },
        update: {
          ...data,
          ...(credentialPayload ? { credentialPayload } : {}),
        },
      });

      await tx.rosterEntry.deleteMany({ where: { team: { leagueId: league.id } } });
      await tx.matchup.deleteMany({ where: { leagueId: league.id } });
      await tx.team.deleteMany({ where: { leagueId: league.id } });

      for (const team of parsed.teams) {
        await tx.team.create({
          data: {
            leagueId: league.id,
            espnTeamId: team.espnTeamId,
            name: team.name,
            abbrev: team.abbrev,
            ownerName: team.ownerName,
            logoUrl: team.logoUrl,
            divisionId: team.divisionId,
            divisionName: team.divisionName,
            wins: team.wins,
            losses: team.losses,
            ties: team.ties,
            pointsFor: team.pointsFor,
            pointsAgainst: team.pointsAgainst,
            percentage: team.percentage,
            gamesBack: team.gamesBack,
            streak: team.streak,
            playoffSeed: team.playoffSeed,
            waiverRank: team.waiverRank,
            rankCalculatedFinal: team.rankCalculatedFinal,
            seasonPoints: team.seasonPoints,
            valuesByStat: json(team.valuesByStat),
            ownerIds: json(team.ownerIds),
            rosterEntries: {
              create: team.roster.map((player) => ({
                espnPlayerId: player.espnPlayerId,
                fullName: player.fullName,
                lineupSlotId: player.lineupSlotId,
                slotLabel: player.slotLabel,
                positionLabel: player.positionLabel,
                proTeamId: player.proTeamId,
                proTeamAbbrev: player.proTeamAbbrev,
                eligibleSlots: json(player.eligibleSlots),
                injuryStatus: player.injuryStatus,
                acquisitionType: player.acquisitionType,
                seasonStats: json(player.seasonStats),
                sortOrder: player.sortOrder,
              })),
            },
          },
        });
      }

      if (parsed.matchups.length > 0) {
        await tx.matchup.createMany({
          data: parsed.matchups.map((matchup) => ({
            leagueId: league.id,
            espnMatchupId: matchup.espnMatchupId,
            matchupPeriodId: matchup.matchupPeriodId,
            winner: matchup.winner,
            playoffTierType: matchup.playoffTierType,
            homeTeamEspnId: matchup.homeTeamEspnId,
            awayTeamEspnId: matchup.awayTeamEspnId,
            homeTotalPoints: matchup.homeTotalPoints,
            awayTotalPoints: matchup.awayTotalPoints,
            homeCategoryWins: matchup.homeCategoryWins,
            homeCategoryLosses: matchup.homeCategoryLosses,
            homeCategoryTies: matchup.homeCategoryTies,
            awayCategoryWins: matchup.awayCategoryWins,
            awayCategoryLosses: matchup.awayCategoryLosses,
            awayCategoryTies: matchup.awayCategoryTies,
            homeScoreByStat: json(matchup.homeScoreByStat),
            awayScoreByStat: json(matchup.awayScoreByStat),
            homePointsByPeriod: json(matchup.homePointsByPeriod),
            awayPointsByPeriod: json(matchup.awayPointsByPeriod),
          })),
        });
      }

      return { id: league.id };
    },
    { timeout: 30_000 },
  );
}

export async function leagueHasStoredCredentials(id: string): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ present: boolean }>>`
    SELECT ("credentialPayload" IS NOT NULL) AS present
    FROM "League"
    WHERE id = ${id}
  `;
  return rows[0]?.present === true;
}

export async function readStoredCredentials(id: string): Promise<EspnLeagueCredentials | null> {
  const rows = await prisma.$queryRaw<Array<{ credentialPayload: string | null }>>`
    SELECT "credentialPayload"
    FROM "League"
    WHERE id = ${id}
  `;
  const payload = rows[0]?.credentialPayload;
  if (!payload) return null;
  const keyRaw = process.env.CREDENTIALS_ENCRYPTION_KEY;
  if (!keyRaw) {
    throw new Error("CREDENTIALS_ENCRYPTION_KEY is not set, so saved ESPN cookies cannot be read.");
  }
  return decryptCredentials(payload, decodeEncryptionKey(keyRaw));
}

export function readScoringItems(value: unknown): ScoringItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    if (typeof record.statId !== "number") return [];
    return [
      {
        statId: record.statId,
        points: typeof record.points === "number" ? record.points : 0,
        isReverseItem: record.isReverseItem === true,
      },
    ];
  });
}
