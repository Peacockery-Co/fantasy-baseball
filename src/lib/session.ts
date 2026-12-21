import { cookies } from "next/headers";
import {
  COMMISSIONER_COOKIE,
  COMMISSIONER_MAX_AGE,
  commissionerSessionToken,
  readCommissionerSession,
  sessionCookieOptions,
} from "./session-token";

export async function readCommissionerSignedIn(): Promise<boolean> {
  const jar = await cookies();
  return readCommissionerSession(jar.get(COMMISSIONER_COOKIE)?.value);
}

export async function setCommissionerSession(): Promise<void> {
  const jar = await cookies();
  jar.set(COMMISSIONER_COOKIE, commissionerSessionToken(), sessionCookieOptions(COMMISSIONER_MAX_AGE));
}

export async function clearCommissionerSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COMMISSIONER_COOKIE);
}
