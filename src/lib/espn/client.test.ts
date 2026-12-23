import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createEspnReadClient } from "./client";
import { parseLeagueResponse } from "./parse";
import { leagueBoxscoreUrl, leagueDraftUrl, leagueHistoryUrl, leagueMatchupReadUrl, leaguePendingTransactionsUrl, leaguePlayerNamesUrl, leagueReadUrl, leagueTransactionsUrl, leagueWriteUrl } from "./urls";

const fixtureDir = path.join(import.meta.dirname, "fixtures");

function load(name: string): unknown {
  return JSON.parse(readFileSync(path.join(fixtureDir, name), "utf8"));
}

describe("ESPN urls", () => {
  it("reads baseball from lm-api-reads and never the write host", () => {
    const url = new URL(leagueReadUrl(2026, 4242));
    expect(url.host).toBe("lm-api-reads.fantasy.espn.com");
    expect(url.pathname).toBe("/apis/v3/games/flb/seasons/2026/segments/0/leagues/4242");
    expect(url.searchParams.getAll("view")).toEqual([
      "mSettings",
      "mTeam",
      "mRoster",
      "mStandings",
      "mMatchupScore",
      "mBoxscore",
    ]);
    expect(url.searchParams.has("scoringPeriodId")).toBe(false);
    expect(url.host).not.toContain("lm-api-writes");
  });

  it("can request the boxscore view that carries category lines", () => {
    const url = new URL(leagueBoxscoreUrl(2026, 4242));
    expect(url.host).toBe("lm-api-reads.fantasy.espn.com");
    expect(url.searchParams.get("view")).toBe("mBoxscore");
    expect(url.searchParams.has("scoringPeriodId")).toBe(false);
  });

  it("can still address one matchup period", () => {
    const url = new URL(leagueMatchupReadUrl(2026, 4242, 12));
    expect(url.searchParams.get("view")).toBe("mMatchupScore");
    expect(url.searchParams.get("matchupPeriodId")).toBe("12");
  });

  it("reads a past season from league history when the season path is gone", () => {
    const url = new URL(leagueHistoryUrl(2015, 4242));
    expect(url.host).toBe("lm-api-reads.fantasy.espn.com");
    expect(url.pathname).toBe("/apis/v3/games/flb/leagueHistory/4242");
    expect(url.searchParams.get("seasonId")).toBe("2015");
    expect(url.searchParams.getAll("view")).toEqual([
      "mSettings",
      "mTeam",
      "mRoster",
      "mStandings",
      "mMatchupScore",
      "mBoxscore",
    ]);
  });

  it("points write urls at the write host", () => {
    const url = new URL(leagueWriteUrl(2026, 4242));
    expect(url.host).toBe("lm-api-writes.fantasy.espn.com");
    expect(url.pathname).toMatch(/\/transactions\/$/);
    expect(url.pathname).toContain("/games/flb/seasons/2026/");
  });

  it("reads pending transactions from the read host", () => {
    const url = new URL(leaguePendingTransactionsUrl(2026, 4242));
    expect(url.host).toBe("lm-api-reads.fantasy.espn.com");
    expect(url.searchParams.get("view")).toBe("mPendingTransactions");
    expect(url.host).not.toContain("lm-api-writes");
  });

  it("reads accepted trades for one scoring period from the read host", () => {
    const url = new URL(leagueTransactionsUrl(2025, 4242, 100));
    expect(url.host).toBe("lm-api-reads.fantasy.espn.com");
    expect(url.searchParams.get("view")).toBe("mTransactions2");
    expect(url.searchParams.get("scoringPeriodId")).toBe("100");
    expect(url.host).not.toContain("lm-api-writes");
  });

  it("reads the draft from the read host", () => {
    const url = new URL(leagueDraftUrl(2026, 4242));
    expect(url.host).toBe("lm-api-reads.fantasy.espn.com");
    expect(url.searchParams.get("view")).toBe("mDraftDetail");
  });

  it("reads player names from the read host", () => {
    const url = new URL(leaguePlayerNamesUrl(2026, 4242));
    expect(url.host).toBe("lm-api-reads.fantasy.espn.com");
    expect(url.searchParams.get("view")).toBe("kona_player_info");
  });
});

describe("createEspnReadClient", () => {
  it("sends cookies only on the request and keeps them out of errors", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      void init;
      return new Response("nope", { status: 500 });
    });
    const client = createEspnReadClient(fetchMock as unknown as typeof fetch);

    await expect(
      client.fetchLeague({
        leagueId: 4242,
        season: 2026,
        credentials: { espnS2: "super-secret-s2", swid: "{SWID-1}" },
      }),
    ).rejects.toThrow(/500/);

    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get("cookie")).toContain("espn_s2=super-secret-s2");
    expect(headers.get("cookie")).toContain("SWID={SWID-1}");
    try {
      await client.fetchLeague({
        leagueId: 4242,
        season: 2026,
        credentials: { espnS2: "super-secret-s2", swid: "{SWID-1}" },
      });
    } catch (error) {
      expect(String(error)).not.toContain("super-secret-s2");
      expect(String(error)).not.toContain("{SWID-1}");
    }
  });

  it("loads mBoxscore when the main payload has no category lines", async () => {
    const base = load("h2h-category.json") as {
      schedule: { home: { cumulativeScore: Record<string, unknown> } }[];
    };
    delete base.schedule[0].home.cumulativeScore.scoreByStat;
    const boxscore = load("h2h-category.json");
    const fetchMock = vi.fn(async (url: string) => {
      const payload = String(url).includes("view=mBoxscore") && !String(url).includes("mRoster") ? boxscore : base;
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    const client = createEspnReadClient(fetchMock as unknown as typeof fetch);
    const raw = await client.fetchLeague({
      leagueId: 4242,
      season: 2026,
      credentials: null,
    });
    const league = parseLeagueResponse(raw);

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(String(fetchMock.mock.calls[1][0])).toContain("view=mBoxscore");
    expect(String(fetchMock.mock.calls[2][0])).toContain("view=proTeamSchedules_wl");
    expect(league.matchups[0].homeScoreByStat["20"].score).toBe(32);
  });

  it("uses league history when the season path returns 404", async () => {
    const league = load("h2h-category.json");
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes("/leagueHistory/")) {
        return new Response(JSON.stringify([league]), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ details: [{ type: "GENERAL_NOT_FOUND" }] }), { status: 404 });
    });
    const client = createEspnReadClient(fetchMock as unknown as typeof fetch);
    const raw = await client.fetchLeague({ leagueId: 4242, season: 2015, credentials: null });
    const parsed = parseLeagueResponse(raw);

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(String(fetchMock.mock.calls[0][0])).toContain("/seasons/2015/");
    expect(String(fetchMock.mock.calls[1][0])).toContain("/leagueHistory/4242");
    expect(String(fetchMock.mock.calls[2][0])).toContain("view=proTeamSchedules_wl");
    expect(parsed.teams.length).toBeGreaterThan(0);
  });

  it("does not try league history after a non-404 failure", async () => {
    const fetchMock = vi.fn(async () => new Response("nope", { status: 500 }));
    const client = createEspnReadClient(fetchMock as unknown as typeof fetch);
    await expect(client.fetchLeague({ leagueId: 4242, season: 2015, credentials: null })).rejects.toThrow(/500/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not fan out period requests for points leagues", async () => {
    const points = load("h2h-points.json");
    const fetchMock = vi.fn(async (url: string) => {
      void url;
      return new Response(JSON.stringify(points), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    const client = createEspnReadClient(fetchMock as unknown as typeof fetch);
    await client.fetchLeague({ leagueId: 777, season: 2026, credentials: null });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls.some((call) => String(call[0]).includes("view=proTeamSchedules_wl"))).toBe(
      true,
    );
  });

  it("reads pending trades with the manager cookies and does not call the write host", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ transactions: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    const client = createEspnReadClient(fetchMock as unknown as typeof fetch);
    await client.fetchPendingTransactions({
      leagueId: 4242,
      season: 2026,
      credentials: { espnS2: "super-secret-s2-value", swid: "{SWID-1}" },
    });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(String(url)).toContain("lm-api-reads.fantasy.espn.com");
    expect(String(url)).toContain("view=mPendingTransactions");
    expect(String(url)).not.toContain("lm-api-writes");
    expect(String(init.headers && (init.headers as Record<string, string>).Cookie)).toContain("espn_s2=");
    expect(String(url)).not.toContain("super-secret-s2-value");
  });

  it("asks ESPN for accepted trades with a fantasy filter and does not put cookies in the url", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ transactions: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    const client = createEspnReadClient(fetchMock as unknown as typeof fetch);
    await client.fetchAcceptedTrades({
      leagueId: 4242,
      season: 2025,
      scoringPeriodId: 100,
      credentials: { espnS2: "super-secret-s2-value", swid: "{SWID-1}" },
    });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(String(url)).toContain("view=mTransactions2");
    expect(String(url)).toContain("scoringPeriodId=100");
    expect(String(url)).not.toContain("lm-api-writes");
    expect(String(url)).not.toContain("super-secret-s2-value");
    expect(headers.get("x-fantasy-filter")).toContain("TRADE_ACCEPT");
    expect(headers.get("cookie")).toContain("espn_s2=super-secret-s2-value");
  });
});
