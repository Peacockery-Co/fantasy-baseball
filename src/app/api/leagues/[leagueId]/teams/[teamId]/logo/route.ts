import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fetchTeamLogo } from "@/lib/fetch-team-logo";
import { readStoredCredentials } from "@/lib/league-store";
import { defaultEspnTeamLogoUrl } from "@/lib/team-logo";

export async function GET(
  _request: Request,
  context: { params: Promise<{ leagueId: string; teamId: string }> },
) {
  const { leagueId, teamId } = await context.params;
  const espnTeamId = Number(teamId);
  if (!Number.isInteger(espnTeamId) || espnTeamId <= 0) {
    return new NextResponse(null, { status: 404 });
  }

  const team = await prisma.team.findUnique({
    where: { leagueId_espnTeamId: { leagueId, espnTeamId } },
    select: {
      logoUrl: true,
      league: { select: { id: true, dataSource: true } },
    },
  });
  if (!team) return new NextResponse(null, { status: 404 });

  let credentials = null;
  if (team.league.dataSource === "espn") {
    try {
      credentials = await readStoredCredentials(team.league.id);
    } catch {
      credentials = null;
    }
  }
  const image =
    (team.logoUrl ? await fetchTeamLogo(team.logoUrl, credentials) : null) ??
    (await fetchTeamLogo(defaultEspnTeamLogoUrl(espnTeamId), null));
  if (!image) return new NextResponse(null, { status: 404 });

  return new NextResponse(image.body, {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
