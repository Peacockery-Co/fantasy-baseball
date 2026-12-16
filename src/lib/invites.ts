import { createHash, randomBytes } from "node:crypto";
import { prisma } from "./db";

export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) return null;
  return email;
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createInviteToken(now = Date.now()): { token: string; tokenHash: string; expiresAt: Date } {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashInviteToken(token),
    expiresAt: new Date(now + INVITE_TTL_MS),
  };
}

export function invitePath(token: string): string {
  return `/sign-in/${token}`;
}

export async function issueInvite(input: {
  email: string;
  espnLeagueId: number;
  espnTeamId: number;
  now?: number;
}): Promise<{ token: string; expiresAt: Date }> {
  const issued = createInviteToken(input.now);
  const now = new Date(input.now ?? Date.now());
  await prisma.$transaction(async (tx) => {
    await tx.managerInvite.updateMany({
      where: { email: input.email, usedAt: null, expiresAt: { gt: now } },
      data: { expiresAt: now },
    });
    await tx.managerInvite.create({
      data: {
        email: input.email,
        espnLeagueId: input.espnLeagueId,
        espnTeamId: input.espnTeamId,
        tokenHash: issued.tokenHash,
        expiresAt: issued.expiresAt,
      },
    });
  });
  return { token: issued.token, expiresAt: issued.expiresAt };
}

export async function acceptInvite(
  token: string,
): Promise<{ ok: true; managerId: string } | { ok: false; error: string }> {
  const invite = await prisma.managerInvite.findUnique({
    where: { tokenHash: hashInviteToken(token) },
  });
  if (!invite || invite.usedAt || invite.expiresAt.getTime() <= Date.now()) {
    return { ok: false, error: "This sign-in link is invalid or has expired." };
  }

  return prisma.$transaction(async (tx) => {
    const claimed = await tx.managerInvite.updateMany({
      where: { id: invite.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (claimed.count !== 1) {
      return { ok: false as const, error: "This sign-in link is invalid or has expired." };
    }

    const existing = await tx.manager.findUnique({ where: { email: invite.email } });
    if (!existing) {
      const created = await tx.manager.create({
        data: {
          email: invite.email,
          espnLeagueId: invite.espnLeagueId,
          espnTeamId: invite.espnTeamId,
        },
      });
      return { ok: true as const, managerId: created.id };
    }

    const moved =
      existing.espnLeagueId !== invite.espnLeagueId || existing.espnTeamId !== invite.espnTeamId;
    const updated = await tx.manager.update({
      where: { id: existing.id },
      data: {
        espnLeagueId: invite.espnLeagueId,
        espnTeamId: invite.espnTeamId,
        ...(moved ? { credentialPayload: null } : {}),
      },
    });
    return { ok: true as const, managerId: updated.id };
  });
}
