"use client";

import { useActionState } from "react";
import { commissionerSignInAction, type FormState } from "@/app/commissioner-actions";

const initialState: FormState = { error: null };

export function CommissionerSignIn({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(commissionerSignInAction, initialState);

  return (
    <form action={action} className="sync-form">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <label>
        Commissioner password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="sync-button" type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
