import { isDraftPosition, type DraftPosition } from "./draft-board-view";
import { originalSlotOwner } from "./draft-records";

export type SetupSlot = {
  overall: number;
  round: number;
  pickInRound: number;
  originalManager: string;
  currentManager: string;
};

export type ImportedPlayer = {
  mlbId: number | null;
  firstName: string;
  lastName: string;
  fullName: string;
  position: DraftPosition;
  mlbTeam: string | null;
};

export type StoredPlayer = {
  mlbId: number | null;
  fullName: string;
  position: string;
  mlbTeam: string | null;
  manualEdit: boolean;
};

const OUTFIELD = new Set(["LF", "CF", "RF", "OF"]);

export function fantasyPosition(abbreviation: string): DraftPosition {
  const code = abbreviation.trim().toUpperCase();
  if (code === "P") return "SP";
  if (code === "TWP") return "DH";
  if (OUTFIELD.has(code)) return "OF";
  if (isDraftPosition(code)) return code;
  return "DH";
}

export function slotsForOrder(order: readonly string[], rounds: number): SetupSlot[] {
  const teams = order.length;
  const slots: SetupSlot[] = [];
  for (let round = 1; round <= rounds; round += 1) {
    for (let pickInRound = 1; pickInRound <= teams; pickInRound += 1) {
      const overall = (round - 1) * teams + pickInRound;
      const manager = originalSlotOwner(order, overall, round);
      slots.push({
        overall,
        round,
        pickInRound,
        originalManager: manager,
        currentManager: manager,
      });
    }
  }
  return slots;
}

export function keeperPlacement(input: {
  slots: readonly SetupSlot[];
  manager: string;
  round: number;
  keeperCount: number;
  playerTaken: boolean;
  overall?: number;
}): { ok: true; overall: number } | { ok: false; error: string } {
  if (input.keeperCount >= 5) {
    return { ok: false, error: `${input.manager} already has 5 keepers.` };
  }
  if (input.playerTaken) {
    return { ok: false, error: "That player is already on a team in this draft." };
  }
  const owned = input.slots.filter((slot) => slot.round === input.round && slot.currentManager === input.manager);
  const chosen = input.overall == null ? owned : owned.filter((slot) => slot.overall === input.overall);
  if (chosen.length === 0) {
    return { ok: false, error: `${input.manager} does not own a pick in round ${input.round}.` };
  }
  if (chosen.length > 1) {
    return { ok: false, error: `${input.manager} owns more than one pick in round ${input.round}. Choose the pick.` };
  }
  return { ok: true, overall: chosen[0].overall };
}

export function tradeSlots(input: {
  slots: readonly SetupSlot[];
  name: string;
  moves: readonly { overall: number; to: string }[];
  filled: ReadonlySet<number>;
}): { ok: true; slots: SetupSlot[]; teams: string[] } | { ok: false; error: string } {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Name the trade." };
  if (input.moves.length === 0) return { ok: false, error: "Choose at least one pick to move." };

  const next = input.slots.map((slot) => ({ ...slot }));
  const teams: string[] = [];
  const remember = (manager: string) => {
    if (!teams.includes(manager)) teams.push(manager);
  };

  for (const move of input.moves) {
    const slot = next.find((item) => item.overall === move.overall);
    if (!slot) return { ok: false, error: `Pick ${move.overall} is not in this draft.` };
    if (input.filled.has(move.overall)) {
      return { ok: false, error: `Pick ${move.overall} already has a player. Clear it before trading the slot.` };
    }
    if (slot.currentManager === move.to) {
      return { ok: false, error: `${move.to} already owns pick ${move.overall}.` };
    }
    remember(slot.currentManager);
    remember(move.to);
    slot.currentManager = move.to;
  }

  return { ok: true, slots: next, teams };
}

export type LiveCheck = { id: "order" | "keepers" | "players"; label: string; ready: boolean };

export function goLiveChecklist(input: {
  managers: readonly string[];
  rounds: number;
  slotCount: number;
  keepersByManager: Record<string, number>;
  playersImported: boolean;
}): { ready: boolean; checks: LiveCheck[] } {
  const orderReady = input.managers.length > 0 && input.slotCount === input.managers.length * input.rounds;
  const keepersReady =
    input.managers.length > 0 && input.managers.every((manager) => input.keepersByManager[manager] === 5);
  const checks: LiveCheck[] = [
    { id: "order", label: "Round 1 order is set", ready: orderReady },
    { id: "keepers", label: "Every team has 5 keepers", ready: keepersReady },
    { id: "players", label: "Players are imported", ready: input.playersImported },
  ];
  return { ready: checks.every((check) => check.ready), checks };
}

type MlbPerson = {
  id: number;
  fullName: string;
  firstName?: string;
  lastName?: string;
  active?: boolean;
  primaryPosition?: { abbreviation?: string };
  currentTeam?: { id?: number };
};

type MlbTeam = { id: number; abbreviation: string };

export function playersFromMlb(people: readonly MlbPerson[], teams: readonly MlbTeam[]): ImportedPlayer[] {
  const abbrev = new Map(teams.map((team) => [team.id, team.abbreviation]));
  return people
    .filter((person) => person.active !== false && person.fullName.trim())
    .map((person) => {
      const names = splitName(person.fullName, person.firstName, person.lastName);
      const teamId = person.currentTeam?.id;
      return {
        mlbId: person.id,
        firstName: names.first,
        lastName: names.last,
        fullName: person.fullName.trim(),
        position: fantasyPosition(person.primaryPosition?.abbreviation ?? ""),
        mlbTeam: teamId == null ? null : abbrev.get(teamId) ?? null,
      };
    });
}

export function parsePlayerCsv(text: string): { players: ImportedPlayer[]; errors: string[] } {
  const players: ImportedPlayer[] = [];
  const errors: string[] = [];
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  for (const [index, line] of lines.entries()) {
    if (index === 0 && /^name\s*,/i.test(line)) continue;
    const [name, position, team] = line.split(",").map((part) => part.trim());
    if (!name || !position) {
      errors.push(`Line ${index + 1} needs a name and a position.`);
      continue;
    }
    if (!isDraftPosition(position.toUpperCase())) {
      errors.push(`Line ${index + 1} has an unknown position.`);
      continue;
    }
    const names = splitName(name);
    players.push({
      mlbId: null,
      firstName: names.first,
      lastName: names.last,
      fullName: name,
      position: position.toUpperCase() as DraftPosition,
      mlbTeam: team ? team.toUpperCase() : null,
    });
  }
  return { players, errors };
}

export function mergeImportedPlayers(existing: readonly StoredPlayer[], incoming: readonly ImportedPlayer[]): StoredPlayer[] {
  return incoming.map((player) => {
    const prior = priorImportedPlayer(existing, player);
    if (prior?.manualEdit) {
      return {
        mlbId: player.mlbId ?? prior.mlbId,
        fullName: player.fullName,
        position: prior.position,
        mlbTeam: prior.mlbTeam,
        manualEdit: true,
      };
    }
    return {
      mlbId: player.mlbId ?? prior?.mlbId ?? null,
      fullName: player.fullName,
      position: player.position,
      mlbTeam: player.mlbTeam,
      manualEdit: false,
    };
  });
}

function priorImportedPlayer(existing: readonly StoredPlayer[], player: ImportedPlayer): StoredPlayer | undefined {
  if (player.mlbId != null) {
    const byId = existing.find((item) => item.mlbId === player.mlbId);
    if (byId) return byId;
    return existing.find((item) => item.mlbId == null && item.fullName === player.fullName);
  }
  const named = existing.filter((item) => item.fullName === player.fullName);
  if (named.length === 1) return named[0];
  return named.find((item) => item.mlbId == null);
}

function splitName(fullName: string, first?: string, last?: string): { first: string; last: string } {
  if (first?.trim() && last?.trim()) return { first: first.trim(), last: last.trim() };
  const [head, ...rest] = fullName.trim().split(/\s+/);
  return { first: head ?? fullName, last: rest.join(" ") || head || fullName };
}
