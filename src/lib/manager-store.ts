import { decodeEncryptionKey, decryptCredentials, encryptCredentials } from "./espn/credentials";
import type { EspnLeagueCredentials } from "./espn/types";
import { prisma } from "./db";

function encryptionKey(): Buffer {
  const keyRaw = process.env.CREDENTIALS_ENCRYPTION_KEY;
  if (!keyRaw) {
    throw new Error("Set CREDENTIALS_ENCRYPTION_KEY before saving ESPN cookies.");
  }
  return decodeEncryptionKey(keyRaw);
}

export async function managerHasCredentials(id: string): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ present: boolean }>>`
    SELECT ("credentialPayload" IS NOT NULL) AS present
    FROM "Manager"
    WHERE id = ${id}
  `;
  return rows[0]?.present === true;
}

export async function readManagerCredentials(id: string): Promise<EspnLeagueCredentials | null> {
  const rows = await prisma.$queryRaw<Array<{ credentialPayload: string | null }>>`
    SELECT "credentialPayload"
    FROM "Manager"
    WHERE id = ${id}
  `;
  const payload = rows[0]?.credentialPayload;
  if (!payload) return null;
  return decryptCredentials(payload, encryptionKey());
}

export async function saveManagerCredentials(id: string, credentials: EspnLeagueCredentials): Promise<void> {
  const payload = encryptCredentials(credentials, encryptionKey());
  await prisma.$executeRaw`
    UPDATE "Manager"
    SET "credentialPayload" = ${payload}, "updatedAt" = NOW()
    WHERE id = ${id}
  `;
}

export async function clearManagerCredentials(id: string): Promise<void> {
  await prisma.$executeRaw`
    UPDATE "Manager"
    SET "credentialPayload" = NULL, "updatedAt" = NOW()
    WHERE id = ${id}
  `;
}
