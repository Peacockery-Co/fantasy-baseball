export interface EspnLeagueCredentials {
  espnS2: string;
  swid: string;
}

export interface ScoringItem {
  statId: number;
  points: number;
  isReverseItem: boolean;
}

export interface DivisionInfo {
  id: number;
  name: string;
  size: number;
}

export interface CategoryStatScore {
  score: number;
  result: "WIN" | "LOSS" | "TIE" | null;
  ineligible: boolean;
}

export interface ParsedRosterPlayer {
  espnPlayerId: number;
  fullName: string;
  lineupSlotId: number;
  slotLabel: string;
  positionLabel: string;
  proTeamId: number;
  proTeamAbbrev: string;
  eligibleSlots: number[];
  injuryStatus: string;
  acquisitionType: string | null;
  seasonStats: Record<string, number>;
  sortOrder: number;
}

export interface ParsedTeam {
  espnTeamId: number;
  name: string;
  abbrev: string;
  ownerName: string;
  ownerIds: string[];
  logoUrl: string | null;
  divisionId: number | null;
  divisionName: string | null;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  percentage: number;
  gamesBack: number;
  streak: string;
  playoffSeed: number | null;
  waiverRank: number | null;
  rankCalculatedFinal: number | null;
  seasonPoints: number;
  valuesByStat: Record<string, number>;
  roster: ParsedRosterPlayer[];
}

export interface ParsedMatchup {
  espnMatchupId: number;
  matchupPeriodId: number;
  winner: string;
  playoffTierType: string | null;
  homeTeamEspnId: number;
  awayTeamEspnId: number | null;
  homeTotalPoints: number;
  awayTotalPoints: number;
  homeCategoryWins: number;
  homeCategoryLosses: number;
  homeCategoryTies: number;
  awayCategoryWins: number;
  awayCategoryLosses: number;
  awayCategoryTies: number;
  homeScoreByStat: Record<string, CategoryStatScore>;
  awayScoreByStat: Record<string, CategoryStatScore>;
  homePointsByPeriod: Record<string, number>;
  awayPointsByPeriod: Record<string, number>;
}

export interface ParsedLeague {
  espnLeagueId: number;
  season: number;
  name: string;
  scoringType: string;
  isPublic: boolean;
  size: number;
  currentMatchupPeriod: number;
  latestScoringPeriod: number;
  scoringPeriodId: number;
  matchupPeriodCount: number;
  scoringItems: ScoringItem[];
  divisions: DivisionInfo[];
  scoringPeriodDates: Record<string, string>;
  teams: ParsedTeam[];
  matchups: ParsedMatchup[];
}

export type SyncInput =
  | {
      ok: true;
      leagueId: number;
      season: number;
      credentials: EspnLeagueCredentials | null;
    }
  | { ok: false; error: string };
