"use server";

import { redirect } from "next/navigation";
import { appOrigin } from "@/lib/app-origin";
import { loadCurrentEspnLeague } from "@/lib/current-league";
import { prisma } from "@/lib/db";
import { swidMatchesOwners, readOwnerIds } from "@/lib/espn/owners";
import { parseEspnCookiePair } from "@/lib/espn/sync-input";
import { invitePath, issueInvite, normalizeEmail } from "@/lib/invites";
import { clearManagerCredentials, saveManagerCredentials } from "@/lib/manager-store";
import { inviteEmailConfigured, sendMagicLink } from "@/lib/send-magic-link";
import {
  clearCommissionerSession,
  clearManagerSession,
  readCommissionerSignedIn,
  readManagerId,
  setCommissionerSession,
} from "@/lib/session";
import { commissionerConfigured, commissionerPasswordMatches } from "@/lib/session-token";

export type FormState = { error: string | null };

export type InviteState = {
  error: string | null;
  link: string | null;
  notice: string | null;
};

export type SignInRequestState = {
  error: string | null;
  notice: string | null;
};

export type CookieState = {
  error: string | null;
  notice: string | null;
};

const inviteInitial = { error: null, link: null, notice: null };

export async function commissionerSignInAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!commissionerConfigured()) {
    return { error: "Commissioner sign-in is not configured." };
  }
  if (!commissionerPasswordMatches(String(formData.get("password") ?? ""))) {
    return { error: "That password does not match." };
  }
  try {
    await setCommissionerSession();
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not start a session." };
  }
  const next = String(formData.get("next") ?? "");
  if (next.startsWith("/drafts/") && !next.includes("://") && !next.includes("\\")) {
    redirect(next);
  }
  redirect("/commissioner");
}

export async function commissionerSignOutAction(): Promise<void> {
  await clearCommissionerSession();
  redirect("/commissioner");
}

export async function inviteManagerAction(
  _previous: InviteState,
  formData: FormData,
): Promise<InviteState> {
  if (!(await readCommissionerSignedIn())) {
    redirect("/commissioner");
  }
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!email) return { ...inviteInitial, error: "Enter the manager's email address." };

  const espnTeamId = Number(String(formData.get("espnTeamId") ?? ""));
  const current = await loadCurrentEspnLeague();
  if (!current) {
    return { ...inviteInitial, error: "Sync a league before inviting managers." };
  }
  const team = current.teams.find((entry) => entry.espnTeamId === espnTeamId);
  if (!team) return { ...inviteInitial, error: "Choose a team from the current season." };

  let issued: { token: string };
  try {
    issued = await issueInvite({
      email,
      espnLeagueId: current.espnLeagueId,
      espnTeamId: team.espnTeamId,
    });
  } catch (error) {
    return {
      ...inviteInitial,
      error: error instanceof Error ? error.message : "The invite could not be saved.",
    };
  }

  const link = `${await appOrigin()}${invitePath(issued.token)}`;
  const delivery = await sendMagicLink(email, link);
  const notice =
    delivery === "sent"
      ? `A sign-in link was emailed to ${email}. It also appears below.`
      : delivery === "failed"
        ? "Email could not be sent. Share the link below."
        : "Email is not configured. Share the link below.";
  return { error: null, link, notice };
}

export async function requestSignInLinkAction(
  _previous: SignInRequestState,
  formData: FormData,
): Promise<SignInRequestState> {
  if (!inviteEmailConfigured()) {
    return {
      error: null,
      notice: "Email delivery is not set up. Ask the commissioner for a sign-in link.",
    };
  }
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  if (!email) return { error: "Enter the email the commissioner used.", notice: null };

  const manager = await prisma.manager.findUnique({
    where: { email },
    select: { email: true, espnLeagueId: true, espnTeamId: true },
  });
  if (manager) {
    try {
      const issued = await issueInvite({
        email: manager.email,
        espnLeagueId: manager.espnLeagueId,
        espnTeamId: manager.espnTeamId,
      });
      const link = `${await appOrigin()}${invitePath(issued.token)}`;
      await sendMagicLink(manager.email, link);
    } catch {
      return { error: "A sign-in link could not be sent.", notice: null };
    }
  }
  return {
    error: null,
    notice: "If that email is on a team, a sign-in link is on its way.",
  };
}

export async function managerSignOutAction(): Promise<void> {
  await clearManagerSession();
  redirect("/sign-in");
}

export async function saveManagerCookiesAction(
  _previous: CookieState,
  formData: FormData,
): Promise<CookieState> {
  const managerId = await readManagerId();
  if (!managerId) redirect("/sign-in");

  if (String(formData.get("intent") ?? "") === "clear") {
    await clearManagerCredentials(managerId);
    return { error: null, notice: "ESPN cookies removed. Pending trades stay hidden." };
  }

  const parsed = parseEspnCookiePair(
    String(formData.get("espnS2") ?? ""),
    String(formData.get("swid") ?? ""),
  );
  if (!parsed.ok) return { error: parsed.error, notice: null };

  const manager = await prisma.manager.findUnique({
    where: { id: managerId },
    select: { espnLeagueId: true, espnTeamId: true },
  });
  if (!manager) redirect("/sign-in");

  const league = await prisma.league.findFirst({
    where: { espnLeagueId: manager.espnLeagueId, dataSource: "espn" },
    orderBy: { season: "desc" },
    select: {
      teams: {
        where: { espnTeamId: manager.espnTeamId },
        select: { ownerIds: true },
      },
    },
  });
  const team = league?.teams[0];
  if (!team) {
    return { error: "Your team is not in the latest sync.", notice: null };
  }
  const ownerIds = readOwnerIds(team.ownerIds);
  if (ownerIds.length === 0) {
    return {
      error: "Re-sync the league so owner ids are saved, then connect ESPN.",
      notice: null,
    };
  }
  if (!swidMatchesOwners(parsed.credentials.swid, ownerIds)) {
    return { error: "Those ESPN cookies do not belong to this team.", notice: null };
  }

  try {
    await saveManagerCredentials(managerId, parsed.credentials);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "ESPN cookies could not be saved.",
      notice: null,
    };
  }
  return { error: null, notice: "ESPN cookies saved. Pending trades load below." };
}
