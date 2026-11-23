export const SLOT_LABEL: Record<number, string> = {
  0: "C",
  1: "1B",
  2: "2B",
  3: "3B",
  4: "SS",
  5: "OF",
  6: "2B/SS",
  7: "1B/3B",
  8: "LF",
  9: "CF",
  10: "RF",
  11: "DH",
  12: "UTIL",
  13: "P",
  14: "SP",
  15: "RP",
  16: "BE",
  17: "IL",
  19: "IF",
};

const SLOT_ORDER = [0, 1, 2, 3, 4, 8, 9, 10, 5, 19, 6, 7, 11, 12, 14, 15, 13, 16, 17];

export const POSITION_LABEL: Record<number, string> = {
  1: "SP",
  2: "C",
  3: "1B",
  4: "2B",
  5: "3B",
  6: "SS",
  7: "LF",
  8: "CF",
  9: "RF",
  10: "DH",
  11: "RP",
};

export const PRO_TEAM: Record<number, string> = {
  0: "FA",
  1: "BAL",
  2: "BOS",
  3: "LAA",
  4: "CWS",
  5: "CLE",
  6: "DET",
  7: "KC",
  8: "MIL",
  9: "MIN",
  10: "NYY",
  11: "ATH",
  12: "SEA",
  13: "TEX",
  14: "TOR",
  15: "ATL",
  16: "CHC",
  17: "CIN",
  18: "HOU",
  19: "LAD",
  20: "WSH",
  21: "NYM",
  22: "PHI",
  23: "PIT",
  24: "STL",
  25: "SD",
  26: "SF",
  27: "COL",
  28: "MIA",
  29: "ARI",
  30: "TB",
};

export const STAT_LABEL: Record<number, string> = {
  0: "AB",
  1: "H",
  2: "AVG",
  3: "2B",
  4: "3B",
  5: "HR",
  6: "XBH",
  8: "TB",
  9: "SLG",
  10: "BB",
  16: "PA",
  17: "OBP",
  18: "OPS",
  20: "R",
  21: "RBI",
  23: "SB",
  24: "CS",
  27: "K",
  32: "GP",
  33: "GS",
  34: "OUTS",
  37: "H",
  39: "BB",
  41: "WHIP",
  45: "ER",
  47: "ERA",
  48: "K",
  53: "W",
  54: "L",
  57: "SV",
  60: "HLD",
  63: "QS",
  82: "K/BB",
  83: "SVHD",
};

export function slotLabel(slotId: number): string {
  return SLOT_LABEL[slotId] ?? `#${slotId}`;
}

export function positionLabel(positionId: number): string {
  return POSITION_LABEL[positionId] ?? "—";
}

export function proTeamAbbrev(proTeamId: number): string {
  return PRO_TEAM[proTeamId] ?? "FA";
}

export function slotSortRank(slotId: number): number {
  const index = SLOT_ORDER.indexOf(slotId);
  return index === -1 ? 80 + slotId : index;
}

export function statLabel(statId: number): string {
  return STAT_LABEL[statId] ?? `#${statId}`;
}
