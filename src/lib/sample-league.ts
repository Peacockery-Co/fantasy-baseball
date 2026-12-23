import { positionLabel, proTeamAbbrev, slotLabel, slotSortRank } from "./espn/constants";
import type { CategoryStatScore, ParsedLeague, ParsedRosterPlayer, ScoringItem } from "./espn/types";
import { defaultEspnTeamLogoUrl } from "./team-logo";

/**
 * SAMPLE DATA. Not an ESPN response and not a real league.
 * Used to render the league, roster, and scoreboard when no live sync is available.
 */
const SCORING_ITEMS: ScoringItem[] = [
  { statId: 20, points: 1, isReverseItem: false },
  { statId: 5, points: 1, isReverseItem: false },
  { statId: 21, points: 1, isReverseItem: false },
  { statId: 23, points: 1, isReverseItem: false },
  { statId: 2, points: 1, isReverseItem: false },
  { statId: 53, points: 1, isReverseItem: false },
  { statId: 57, points: 1, isReverseItem: false },
  { statId: 48, points: 1, isReverseItem: false },
  { statId: 47, points: 1, isReverseItem: true },
  { statId: 41, points: 1, isReverseItem: true },
];

const LINEUP = [
  { slot: 0, pos: 2, kind: "h" as const },
  { slot: 1, pos: 3, kind: "h" as const },
  { slot: 2, pos: 4, kind: "h" as const },
  { slot: 3, pos: 5, kind: "h" as const },
  { slot: 4, pos: 6, kind: "h" as const },
  { slot: 8, pos: 7, kind: "h" as const },
  { slot: 9, pos: 8, kind: "h" as const },
  { slot: 10, pos: 9, kind: "h" as const },
  { slot: 12, pos: 10, kind: "h" as const },
  { slot: 14, pos: 1, kind: "p" as const },
  { slot: 14, pos: 1, kind: "p" as const },
  { slot: 15, pos: 11, kind: "p" as const },
  { slot: 16, pos: 7, kind: "h" as const },
  { slot: 17, pos: 5, kind: "h" as const },
];

const FIRST = [
  "Jonah",
  "Miles",
  "Evan",
  "Luis",
  "Chris",
  "Andre",
  "Noah",
  "Felix",
  "Omar",
  "Pete",
  "Imani",
  "Rosa",
  "Helen",
  "Quinn",
];

const LAST = ["Hale", "Cho", "Ward", "Voss", "Ng", "Adler"];

const TEAMS = [
  { id: 1, name: "Harbor Pilots", abbrev: "HBR", owner: "Casey Holt", divisionId: 0, wins: 3, losses: 1, pointsFor: 40 },
  { id: 2, name: "Lantern Club", abbrev: "LNT", owner: "Priya Shah", divisionId: 0, wins: 3, losses: 1, pointsFor: 28 },
  { id: 3, name: "Fog Bank", abbrev: "FOG", owner: "Ellis Ward", divisionId: 0, wins: 1, losses: 3, pointsFor: 18 },
  { id: 4, name: "Red Buoys", abbrev: "RDB", owner: "Mateo Cruz", divisionId: 1, wins: 3, losses: 1, pointsFor: 34 },
  { id: 5, name: "Keel Haulers", abbrev: "KEEL", owner: "Noor Adel", divisionId: 1, wins: 1, losses: 3, pointsFor: 16 },
  { id: 6, name: "Tide Charts", abbrev: "TIDE", owner: "Sam Ibarra", divisionId: 1, wins: 1, losses: 3, pointsFor: 14 },
];

function hitterStats(teamIndex: number, playerIndex: number): Record<string, number> {
  const strength = 6 - teamIndex;
  return {
    "20": 38 + strength * 4 + (playerIndex % 5),
    "5": 8 + (strength % 4) + (playerIndex % 3),
    "21": 32 + strength * 3 + playerIndex,
    "23": 4 + ((playerIndex + strength) % 8),
    "2": Number((0.242 + strength * 0.006 + (playerIndex % 4) * 0.004).toFixed(3)),
  };
}

function pitcherStats(teamIndex: number, playerIndex: number, isCloser: boolean): Record<string, number> {
  const strength = 6 - teamIndex;
  return {
    "53": isCloser ? 2 : 6 + (strength % 5),
    "57": isCloser ? 14 + strength : 0,
    "48": 48 + strength * 8 + playerIndex * 3,
    "47": Number((4.4 - strength * 0.18 + (playerIndex % 2) * 0.2).toFixed(2)),
    "41": Number((1.38 - strength * 0.04).toFixed(2)),
  };
}

function buildRoster(teamIndex: number): ParsedRosterPlayer[] {
  return LINEUP.map((spot, playerIndex) => {
    const espnPlayerId = 8000 + teamIndex * 100 + playerIndex;
    const injuryStatus = playerIndex === 13 ? "INJURY_RESERVE" : playerIndex === 12 ? "DAY_TO_DAY" : "ACTIVE";
    return {
      espnPlayerId,
      fullName: `${FIRST[playerIndex]} ${LAST[teamIndex]}`,
      lineupSlotId: spot.slot,
      slotLabel: slotLabel(spot.slot),
      positionLabel: positionLabel(spot.pos),
      proTeamId: ((teamIndex * 3 + playerIndex) % 30) + 1,
      proTeamAbbrev: proTeamAbbrev(((teamIndex * 3 + playerIndex) % 30) + 1),
      eligibleSlots: [spot.slot, 12, 16],
      injuryStatus,
      acquisitionType: "DRAFT",
      seasonStats:
        spot.kind === "h"
          ? hitterStats(teamIndex, playerIndex)
          : pitcherStats(teamIndex, playerIndex, spot.slot === 15),
      sortOrder: slotSortRank(spot.slot) * 1000 + playerIndex,
    };
  });
}

function seasonTotals(roster: ParsedRosterPlayer[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const player of roster) {
    for (const [statId, value] of Object.entries(player.seasonStats)) {
      if (statId === "2" || statId === "47" || statId === "41") continue;
      totals[statId] = (totals[statId] ?? 0) + value;
    }
  }
  const hitters = roster.filter((player) => player.seasonStats["2"] !== undefined);
  const pitchers = roster.filter((player) => player.seasonStats["47"] !== undefined);
  totals["2"] =
    hitters.reduce((sum, player) => sum + player.seasonStats["2"], 0) / Math.max(hitters.length, 1);
  totals["47"] =
    pitchers.reduce((sum, player) => sum + player.seasonStats["47"], 0) / Math.max(pitchers.length, 1);
  totals["41"] =
    pitchers.reduce((sum, player) => sum + player.seasonStats["41"], 0) / Math.max(pitchers.length, 1);
  return totals;
}

const WEEKLY: Record<number, [number, number]> = {
  20: [36, 28],
  5: [9, 6],
  21: [33, 24],
  23: [6, 3],
  2: [0.286, 0.251],
  53: [4, 2],
  57: [3, 1],
  48: [46, 38],
  47: [2.84, 4.11],
  41: [1.08, 1.34],
};

function categorySide(
  statId: number,
  score: number,
  result: "WIN" | "LOSS" | "TIE",
): CategoryStatScore {
  return { score, result, ineligible: false };
}

function matchupScores(homeWins: number, salt: number): {
  home: Record<string, CategoryStatScore>;
  away: Record<string, CategoryStatScore>;
  homeRecord: [number, number, number];
  awayRecord: [number, number, number];
} {
  const home: Record<string, CategoryStatScore> = {};
  const away: Record<string, CategoryStatScore> = {};
  let ties = 0;
  SCORING_ITEMS.forEach((item, index) => {
    const [better, worse] = WEEKLY[item.statId];
    const rate = item.statId === 2 || item.statId === 47 || item.statId === 41;
    const nudgedBetter = rate ? better : better + (index % 2) + salt;
    const nudgedWorse = rate ? worse : worse + (salt % 2);
    if (index === 9 && homeWins === 5) {
      home[String(item.statId)] = categorySide(item.statId, nudgedBetter, "TIE");
      away[String(item.statId)] = categorySide(item.statId, nudgedBetter, "TIE");
      ties = 1;
      return;
    }
    const homeGetsBetter = index < homeWins;
    const homeScore = homeGetsBetter ? nudgedBetter : nudgedWorse;
    const awayScore = homeGetsBetter ? nudgedWorse : nudgedBetter;
    home[String(item.statId)] = categorySide(item.statId, homeScore, homeGetsBetter ? "WIN" : "LOSS");
    away[String(item.statId)] = categorySide(item.statId, awayScore, homeGetsBetter ? "LOSS" : "WIN");
  });
  const awayWins = SCORING_ITEMS.length - homeWins - ties;
  return {
    home,
    away,
    homeRecord: [homeWins, awayWins, ties],
    awayRecord: [awayWins, homeWins, ties],
  };
}

type Pairing = { period: number; home: number; away: number; homeWins: number; winner: "HOME" | "AWAY" };

const PAIRINGS: Pairing[] = [
  { period: 1, home: 1, away: 2, homeWins: 7, winner: "HOME" },
  { period: 1, home: 4, away: 3, homeWins: 6, winner: "HOME" },
  { period: 1, home: 5, away: 6, homeWins: 6, winner: "HOME" },
  { period: 2, home: 1, away: 3, homeWins: 8, winner: "HOME" },
  { period: 2, home: 2, away: 5, homeWins: 6, winner: "HOME" },
  { period: 2, home: 4, away: 6, homeWins: 7, winner: "HOME" },
  { period: 3, home: 4, away: 1, homeWins: 6, winner: "HOME" },
  { period: 3, home: 2, away: 3, homeWins: 6, winner: "HOME" },
  { period: 3, home: 6, away: 5, homeWins: 5, winner: "HOME" },
  { period: 4, home: 1, away: 5, homeWins: 7, winner: "HOME" },
  { period: 4, home: 2, away: 6, homeWins: 8, winner: "HOME" },
  { period: 4, home: 3, away: 4, homeWins: 6, winner: "HOME" },
];

export const SAMPLE_LEAGUE_ID = 9000001;
export const SAMPLE_POINTS_LEAGUE_ID = 9000002;
export const SAMPLE_SEASON = 2026;

export function buildSampleLeague(): ParsedLeague {
  const teams = TEAMS.map((team, teamIndex) => {
    const roster = buildRoster(teamIndex);
    const games = team.wins + team.losses;
    return {
      espnTeamId: team.id,
      name: team.name,
      abbrev: team.abbrev,
      ownerName: team.owner,
      ownerIds: [],
      logoUrl: defaultEspnTeamLogoUrl(team.id),
      divisionId: team.divisionId,
      divisionName: team.divisionId === 0 ? "North Wharf" : "South Pier",
      wins: team.wins,
      losses: team.losses,
      ties: 0,
      pointsFor: team.pointsFor,
      pointsAgainst: 50 - team.pointsFor,
      percentage: team.wins / games,
      gamesBack: team.wins === 3 ? 0 : 2,
      streak: team.wins === 3 ? "W1" : "L1",
      playoffSeed: team.id,
      waiverRank: team.id,
      rankCalculatedFinal: null,
      seasonPoints: 0,
      valuesByStat: seasonTotals(roster),
      roster,
    };
  });

  return {
    espnLeagueId: SAMPLE_LEAGUE_ID,
    season: SAMPLE_SEASON,
    name: "Harbor League",
    scoringType: "H2H_CATEGORY",
    isPublic: true,
    size: teams.length,
    currentMatchupPeriod: 4,
    latestScoringPeriod: 28,
    scoringPeriodId: 28,
    matchupPeriodCount: 4,
    scoringItems: SCORING_ITEMS,
    divisions: [
      { id: 0, name: "North Wharf", size: 3 },
      { id: 1, name: "South Pier", size: 3 },
    ],
    scoringPeriodDates: {},
    teams,
    matchups: PAIRINGS.map((pairing, index) => {
      const scores = matchupScores(pairing.homeWins, pairing.period + pairing.home);
      return {
        espnMatchupId: pairing.period * 10 + index,
        matchupPeriodId: pairing.period,
        winner: pairing.winner,
        playoffTierType: "NONE",
        homeTeamEspnId: pairing.home,
        awayTeamEspnId: pairing.away,
        homeTotalPoints: 0,
        awayTotalPoints: 0,
        homeCategoryWins: scores.homeRecord[0],
        homeCategoryLosses: scores.homeRecord[1],
        homeCategoryTies: scores.homeRecord[2],
        awayCategoryWins: scores.awayRecord[0],
        awayCategoryLosses: scores.awayRecord[1],
        awayCategoryTies: scores.awayRecord[2],
        homeScoreByStat: scores.home,
        awayScoreByStat: scores.away,
        homePointsByPeriod: {},
        awayPointsByPeriod: {},
      };
    }),
  };
}

export function buildPointsSampleLeague(): ParsedLeague {
  const teams = [
    { id: 1, name: "West Dock", abbrev: "WEST", owner: "Amina Cole", wins: 2, losses: 0, pf: 640.5, pa: 510 },
    { id: 2, name: "East Dock", abbrev: "EAST", owner: "Hugo Pell", wins: 1, losses: 1, pf: 590, pa: 600.5 },
    { id: 3, name: "Dry Storage", abbrev: "DRY", owner: "Lila Chen", wins: 1, losses: 1, pf: 575.5, pa: 580 },
    { id: 4, name: "Night Watch", abbrev: "NITE", owner: "Owen Park", wins: 0, losses: 2, pf: 488, pa: 603.5 },
  ].map((team) => ({
    espnTeamId: team.id,
    name: team.name,
    abbrev: team.abbrev,
    ownerName: team.owner,
    ownerIds: [],
    logoUrl: defaultEspnTeamLogoUrl(team.id),
    divisionId: null,
    divisionName: null,
    wins: team.wins,
    losses: team.losses,
    ties: 0,
    pointsFor: team.pf,
    pointsAgainst: team.pa,
    percentage: team.wins / (team.wins + team.losses),
    gamesBack: team.wins === 2 ? 0 : team.wins === 1 ? 1 : 2,
    streak: team.wins === 2 ? "W2" : team.wins === 1 ? "W1" : "L2",
    playoffSeed: team.id,
    waiverRank: team.id,
    rankCalculatedFinal: null,
    seasonPoints: team.pf,
    valuesByStat: { "5": 40 + team.id, "48": 120 + team.id * 5 },
    roster: [0, 1, 14, 16].map((slot, index) => ({
      espnPlayerId: 9100 + team.id * 10 + index,
      fullName: `${["Ruthie", "Theo", "Maren", "Cal"][index]} ${team.owner.split(" ")[1]}`,
      lineupSlotId: slot,
      slotLabel: slotLabel(slot),
      positionLabel: positionLabel([2, 3, 1, 7][index]),
      proTeamId: team.id + index,
      proTeamAbbrev: proTeamAbbrev(team.id + index),
      eligibleSlots: [slot],
      injuryStatus: index === 3 ? "DAY_TO_DAY" : "ACTIVE",
      acquisitionType: "DRAFT",
      seasonStats: (slot === 14
        ? { "48": 80, "53": 6, "47": 3.21, "41": 1.14 }
        : { "20": 30, "5": 10, "21": 28, "2": 0.271 }) as Record<string, number>,
      sortOrder: slotSortRank(slot) * 1000 + index,
    })),
  }));

  const games = [
    { id: 1, home: 1, away: 2, homePoints: 322, awayPoints: 304, winner: "HOME" as const },
    { id: 2, home: 3, away: 4, homePoints: 280.5, awayPoints: 241, winner: "HOME" as const },
  ];

  return {
    espnLeagueId: SAMPLE_POINTS_LEAGUE_ID,
    season: SAMPLE_SEASON,
    name: "Pier Points",
    scoringType: "H2H_POINTS",
    isPublic: true,
    size: 4,
    currentMatchupPeriod: 1,
    latestScoringPeriod: 61,
    scoringPeriodId: 61,
    matchupPeriodCount: 1,
    scoringItems: [
      { statId: 5, points: 4, isReverseItem: false },
      { statId: 48, points: 1, isReverseItem: false },
      { statId: 20, points: 1, isReverseItem: false },
    ],
    divisions: [],
    scoringPeriodDates: {},
    teams,
    matchups: games.map((game) => ({
      espnMatchupId: game.id,
      matchupPeriodId: 1,
      winner: game.winner,
      playoffTierType: "NONE",
      homeTeamEspnId: game.home,
      awayTeamEspnId: game.away,
      homeTotalPoints: game.homePoints,
      awayTotalPoints: game.awayPoints,
      homeCategoryWins: 0,
      homeCategoryLosses: 0,
      homeCategoryTies: 0,
      awayCategoryWins: 0,
      awayCategoryLosses: 0,
      awayCategoryTies: 0,
      homeScoreByStat: {},
      awayScoreByStat: {},
      homePointsByPeriod: { "55": game.homePoints * 0.4, "56": game.homePoints * 0.6 },
      awayPointsByPeriod: { "55": game.awayPoints * 0.45, "56": game.awayPoints * 0.55 },
    })),
  };
}
