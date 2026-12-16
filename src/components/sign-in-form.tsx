"use client";

import { useActionState } from "react";
import { requestSignInLinkAction, type SignInRequestState } from "@/app/manager-actions";

const initialState: SignInRequestState = { error: null, notice: null };

export function SignInForm() {
  const [state, action, pending] = useActionState(requestSignInLinkAction, initialState);

  return (
    <form action={action} className="sync-form">
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required placeholder="name@example.com" />
      </label>
      <p className="field-help">
        Use the email the commissioner invited. A new link expires the previous one.
      </p>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.notice ? <p role="status">{state.notice}</p> : null}
      <button className="sync-button" type="submit" disabled={pending}>
        {pending ? "Sending…" : "Email me a sign-in link"}
      </button>
    </form>
  );
}
