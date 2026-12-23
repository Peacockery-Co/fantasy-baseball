import { createEspnReadClient } from "./espn/client";
import { scoringPeriodDatesFromSchedule, readScoringPeriodDates } from "./espn/scoring-period-dates";
import { prisma } from "./db";
import { readStoredCredentials } from "./league-store";
import { sanitizeTeamLogoUrl } from "./team-logo";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function credentialsForLeague(league: {
  id: string;
  espnLeagueId: number;
}): Promise<Awaited<ReturnType<typeof readStoredCredentials>>> {
  const own = await readStoredCredentials(league.id);
  if (own) return own;
  const rows = await prisma.league.findMany({
    where: { espnLeagueId: league.espnLeagueId, dataSource: "espn" },
    select: { id: true },
    orderBy: { season: "desc" },
  });
  for (const row of rows) {
    if (row.id === league.id) continue;
    const credentials = await readStoredCredentials(row.id);
    if (credentials) return credentials;
  }
  return null;
}

/** Fill in ESPN logos and scoring-period dates for leagues synced before those fields existed. */
export async function ensureScoreboardMedia(leagueId: string): Promise<void> {
  const league = await prisma.league.findUnique({
    where: { id: leagueId },
    select: {
      id: true,
      espnLeagueId: true,
      season: true,
      dataSource: true,
      scoringPeriodDates: true,
      teams: { select: { espnTeamId: true, logoUrl: true } },
    },
  });
  if (!league || league.dataSource !== "espn") return;

  const missingLogos = league.teams.length > 0 && league.teams.every((team) => !team.logoUrl);
  const missingDates = Object.keys(readScoringPeriodDates(league.scoringPeriodDates)).length === 0;
  if (!missingLogos && !missingDates) return;

  let credentials: Awaited<ReturnType<typeof readStoredCredentials>> = null;
  try {
    credentials = await credentialsForLeague(league);
  } catch {
    credentials = null;
  }
  const client = createEspnReadClient();

  if (missingLogos) {
    try {
      const raw = await client.fetchTeams({
        leagueId: league.espnLeagueId,
        season: league.season,
        credentials,
      });
      const teams = isRecord(raw) && Array.isArray(raw.teams) ? raw.teams.filter(isRecord) : [];
      for (const team of teams) {
        const espnTeamId = typeof team.id === "number" ? team.id : Number(team.id);
        const logoUrl = sanitizeTeamLogoUrl(team.logo);
        if (!Number.isInteger(espnTeamId) || !logoUrl) continue;
        await prisma.team.updateMany({
          where: { leagueId: league.id, espnTeamId },
          data: { logoUrl },
        });
      }
    } catch {
      // Keep the scoreboard usable even if ESPN logos cannot be refreshed.
    }
  }

  if (missingDates) {
    try {
      const schedule = await client.fetchSeasonSchedule({
        season: league.season,
        credentials,
      });
      const scoringPeriodDates = scoringPeriodDatesFromSchedule(schedule);
      if (Object.keys(scoringPeriodDates).length > 0) {
        await prisma.league.update({
          where: { id: league.id },
          data: { scoringPeriodDates },
        });
      }
    } catch {
      // Period labels can fall back to "Matchup N".
    }
  }
}
