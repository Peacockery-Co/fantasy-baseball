"use client";

import { useActionState } from "react";
import { saveManagerCookiesAction, type CookieState } from "@/app/manager-actions";

const initialState: CookieState = { error: null, notice: null };

export function EspnCookieForm({ connected }: { connected: boolean }) {
  const [state, action, pending] = useActionState(saveManagerCookiesAction, initialState);

  return (
    <form action={action} className="sync-form" autoComplete="off">
      <p className="field-help">
        ESPN does not offer sign-in for other sites. To see pending trades, paste{" "}
        <code>espn_s2</code> and <code>SWID</code> from a browser where you are signed in at
        espn.com. Do not enter your ESPN password. The cookies are encrypted before they are
        stored, and this app only uses them to read trades for your team.
      </p>
      <label>
        espn_s2
        <input name="espnS2" type="password" autoComplete="off" spellCheck={false} />
      </label>
      <label>
        SWID
        <input
          name="swid"
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder="{XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX}"
        />
      </label>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.notice ? <p role="status">{state.notice}</p> : null}
      <div className="button-row">
        <button className="sync-button" type="submit" name="intent" value="save" disabled={pending}>
          {pending ? "Saving…" : connected ? "Replace ESPN cookies" : "Save ESPN cookies"}
        </button>
        {connected ? (
          <button className="button-quiet" type="submit" name="intent" value="clear" disabled={pending}>
            Remove cookies
          </button>
        ) : null}
      </div>
    </form>
  );
}
