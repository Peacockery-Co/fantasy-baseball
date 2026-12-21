"use server";

import { redirect } from "next/navigation";
import {
  clearCommissionerSession,
  setCommissionerSession,
} from "@/lib/session";
import { commissionerConfigured, commissionerPasswordMatches } from "@/lib/session-token";

export type FormState = { error: string | null };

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
