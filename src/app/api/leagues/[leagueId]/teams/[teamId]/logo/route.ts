import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fetchTeamLogo } from "@/lib/fetch-team-logo";
import { readStoredCredentials } from "@/lib/league-store";
import { optimizeTeamLogo } from "@/lib/optimize-team-logo";
import { readCachedTeamLogo, writeCachedTeamLogo } from "@/lib/team-logo-cache";
import { defaultEspnTeamLogoUrl, teamLogoCacheControl } from "@/lib/team-logo";

function logoResponse(body: Buffer, contentType: string, version: string | null) {
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": teamLogoCacheControl(version),
    },
  });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ leagueId: string; teamId: string }> },
) {
  const { leagueId, teamId } = await context.params;
  const espnTeamId = Number(teamId);
  if (!Number.isInteger(espnTeamId) || espnTeamId <= 0) {
    return new NextResponse(null, { status: 404 });
  }

  const version = new URL(request.url).searchParams.get("v");
  const team = await prisma.team.findUnique({
    where: { leagueId_espnTeamId: { leagueId, espnTeamId } },
    select: {
      logoUrl: true,
      league: { select: { id: true, dataSource: true } },
    },
  });
  if (!team) return new NextResponse(null, { status: 404 });

  const sourceUrl = team.logoUrl || defaultEspnTeamLogoUrl(espnTeamId);
  const cached = readCachedTeamLogo(leagueId, espnTeamId, sourceUrl);
  if (cached) return logoResponse(cached.body, cached.contentType, version);

  let credentials = null;
  if (team.league.dataSource === "espn") {
    try {
      credentials = await readStoredCredentials(team.league.id);
    } catch {
      credentials = null;
    }
  }
  const customLogo = team.logoUrl ? await fetchTeamLogo(team.logoUrl, credentials) : null;
  const image = customLogo ?? (await fetchTeamLogo(defaultEspnTeamLogoUrl(espnTeamId), null));
  if (!image) return new NextResponse(null, { status: 404 });

  const optimized = await optimizeTeamLogo(image.body, image.contentType);
  if (customLogo || !team.logoUrl) {
    writeCachedTeamLogo(leagueId, espnTeamId, sourceUrl, optimized);
  }
  return logoResponse(optimized.body, optimized.contentType, version);
}
