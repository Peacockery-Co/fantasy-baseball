import { createEspnReadClient } from "../src/lib/espn/client";
import { parseLeagueResponse } from "../src/lib/espn/parse";

const leagueId = Number(process.argv[2] ?? "101");
const season = Number(process.argv[3] ?? "2026");

async function main() {
  const raw = await createEspnReadClient().fetchLeague({
    leagueId,
    season,
    credentials: null,
  });
  const league = parseLeagueResponse(raw);
  const withCategories = league.matchups.filter(
    (matchup) => Object.keys(matchup.homeScoreByStat).length > 0,
  ).length;

  console.log(
    JSON.stringify(
      {
        name: league.name,
        scoringType: league.scoringType,
        teams: league.teams.length,
        rosteredPlayers: league.teams.reduce((count, team) => count + team.roster.length, 0),
        matchups: league.matchups.length,
        matchupsWithCategoryScores: withCategories,
      },
      null,
      2,
    ),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Probe failed");
  process.exitCode = 1;
});
