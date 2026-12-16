import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { decodeEncryptionKey } from "./espn/credentials";

export const COMMISSIONER_COOKIE = "fba_commissioner";
export const MANAGER_COOKIE = "fba_manager";
export const COMMISSIONER_MAX_AGE = 60 * 60 * 12;
export const MANAGER_MAX_AGE = 60 * 60 * 24 * 30;

export function commissionerConfigured(): boolean {
  return Boolean(process.env.COMMISSIONER_PASSWORD?.trim());
}

export function commissionerPasswordMatches(input: string): boolean {
  const expected = process.env.COMMISSIONER_PASSWORD ?? "";
  if (!expected.trim()) return false;
  const actual = createHash("sha256").update(input).digest();
  const wanted = createHash("sha256").update(expected).digest();
  return timingSafeEqual(actual, wanted);
}

function signingKey(): Buffer | null {
  const raw = process.env.CREDENTIALS_ENCRYPTION_KEY?.trim();
  if (!raw) return null;
  try {
    return decodeEncryptionKey(raw);
  } catch {
    return null;
  }
}

export function sessionSigningReady(): boolean {
  return signingKey() !== null;
}

function sign(payload: string): string {
  const key = signingKey();
  if (!key) {
    throw new Error("Set CREDENTIALS_ENCRYPTION_KEY before signing in.");
  }
  const mac = createHmac("sha256", key).update(payload).digest("base64url");
  return `${payload}.${mac}`;
}

function verify(token: string): string | null {
  const key = signingKey();
  if (!key) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const mac = token.slice(dot + 1);
  const expected = createHmac("sha256", key).update(payload).digest("base64url");
  const actual = Buffer.from(mac);
  const wanted = Buffer.from(expected);
  if (actual.length !== wanted.length || !timingSafeEqual(actual, wanted)) return null;
  return payload;
}

export function commissionerSessionToken(now = Date.now()): string {
  const exp = now + COMMISSIONER_MAX_AGE * 1000;
  return sign(`c.${exp}`);
}

export function managerSessionToken(managerId: string, now = Date.now()): string {
  const exp = now + MANAGER_MAX_AGE * 1000;
  return sign(`m.${managerId}.${exp}`);
}

export function readCommissionerSession(token: string | undefined, now = Date.now()): boolean {
  if (!token) return false;
  const payload = verify(token);
  if (!payload) return false;
  const [kind, expRaw] = payload.split(".");
  if (kind !== "c") return false;
  const exp = Number(expRaw);
  return Number.isFinite(exp) && exp >= now;
}

export function readManagerSession(token: string | undefined, now = Date.now()): string | null {
  if (!token) return null;
  return readManagerPayload(token, now);
}

function readManagerPayload(token: string, now: number): string | null {
  const payload = verify(token);
  if (!payload) return null;
  const [kind, id, expRaw] = payload.split(".");
  if (kind !== "m" || !id) return null;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < now) return null;
  return id;
}

export function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}
