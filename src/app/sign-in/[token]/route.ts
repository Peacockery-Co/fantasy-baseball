import { NextResponse } from "next/server";
import { acceptInvite } from "@/lib/invites";
import {
  MANAGER_COOKIE,
  MANAGER_MAX_AGE,
  managerSessionToken,
  sessionCookieOptions,
} from "@/lib/session-token";

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const result = await acceptInvite(token);
  if (!result.ok) {
    const url = new URL("/sign-in", request.url);
    url.searchParams.set("error", result.error);
    return NextResponse.redirect(url);
  }

  let session: string;
  try {
    session = managerSessionToken(result.managerId);
  } catch (error) {
    const url = new URL("/sign-in", request.url);
    const message = error instanceof Error ? error.message : "Could not start a session.";
    url.searchParams.set("error", message);
    return NextResponse.redirect(url);
  }

  const response = NextResponse.redirect(new URL("/me", request.url));
  response.cookies.set(MANAGER_COOKIE, session, sessionCookieOptions(MANAGER_MAX_AGE));
  return response;
}
