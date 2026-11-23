import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "./db";
import { parseLeagueResponse } from "./espn/parse";
import { leagueHasStoredCredentials, persistParsedLeague, readStoredCredentials } from "./league-store";

const secret = {
  espnS2: "test-only-espn-s2-value-0123456789",
  swid: "{AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE}",
};

async function databaseReady(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

const ready = await databaseReady();

describe.skipIf(!ready)("persistParsedLeague credentials", () => {
  const fixture = parseLeagueResponse(
    JSON.parse(
      readFileSync(path.join(import.meta.dirname, "espn/fixtures/h2h-category.json"), "utf8"),
    ),
  );

  afterAll(async () => {
    await prisma.league.deleteMany({
      where: { espnLeagueId: fixture.espnLeagueId, season: fixture.season },
    });
  });

  it("stores cookies encrypted and leaves them out of the league page query", async () => {
    process.env.CREDENTIALS_ENCRYPTION_KEY = Buffer.alloc(32, 4).toString("base64");
    const saved = await persistParsedLeague(fixture, { credentials: secret, dataSource: "espn" });

    const stored = await prisma.league.findUnique({
      where: { id: saved.id },
      select: { credentialPayload: true },
    });
    expect(stored?.credentialPayload).toBeTruthy();
    expect(stored?.credentialPayload).not.toContain(secret.espnS2);
    expect(stored?.credentialPayload).not.toContain(secret.swid);

    const page = await prisma.league.findUnique({
      where: { id: saved.id },
      select: {
        id: true,
        name: true,
        espnLeagueId: true,
        season: true,
        scoringType: true,
        teams: { select: { name: true, rosterEntries: { select: { fullName: true } } } },
      },
    });
    expect(JSON.stringify(page)).not.toContain(secret.espnS2);
    expect(page?.teams[0]?.rosterEntries[0]?.fullName).toBe("Jonah Hale");
    expect(await leagueHasStoredCredentials(saved.id)).toBe(true);
    expect(await readStoredCredentials(saved.id)).toEqual(secret);
  });
});
