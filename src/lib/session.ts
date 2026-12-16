import { cookies } from "next/headers";
import {
  COMMISSIONER_COOKIE,
  COMMISSIONER_MAX_AGE,
  MANAGER_COOKIE,
  MANAGER_MAX_AGE,
  commissionerSessionToken,
  managerSessionToken,
  readCommissionerSession,
  readManagerSession,
  sessionCookieOptions,
} from "./session-token";

export async function readCommissionerSignedIn(): Promise<boolean> {
  const jar = await cookies();
  return readCommissionerSession(jar.get(COMMISSIONER_COOKIE)?.value);
}

export async function readManagerId(): Promise<string | null> {
  const jar = await cookies();
  return readManagerSession(jar.get(MANAGER_COOKIE)?.value);
}

export async function setCommissionerSession(): Promise<void> {
  const jar = await cookies();
  jar.set(COMMISSIONER_COOKIE, commissionerSessionToken(), sessionCookieOptions(COMMISSIONER_MAX_AGE));
}

export async function setManagerSession(managerId: string): Promise<void> {
  const jar = await cookies();
  jar.set(MANAGER_COOKIE, managerSessionToken(managerId), sessionCookieOptions(MANAGER_MAX_AGE));
}

export async function clearCommissionerSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COMMISSIONER_COOKIE);
}

export async function clearManagerSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(MANAGER_COOKIE);
}
