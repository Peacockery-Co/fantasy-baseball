import { persistParsedLeague } from "../src/lib/league-store";
import { buildPointsSampleLeague, buildSampleLeague } from "../src/lib/sample-league";

async function main() {
  for (const league of [buildSampleLeague(), buildPointsSampleLeague()]) {
    const saved = await persistParsedLeague(league, { credentials: null, dataSource: "sample" });
    console.log(`Seeded sample league ${saved.id} (${league.name}, ${league.season}).`);
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Seed failed");
    process.exitCode = 1;
  })
  .finally(async () => {
    const { prisma } = await import("../src/lib/db");
    await prisma.$disconnect();
  });
