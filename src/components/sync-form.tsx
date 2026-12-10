"use client";

import { useActionState } from "react";
import { syncLeagueAction, type ActionState } from "@/app/actions";

const initialState: ActionState = { error: null };

export function SyncForm() {
  const [state, action, pending] = useActionState(syncLeagueAction, initialState);

  return (
    <form action={action} className="sync-form" autoComplete="off">
      <div className="field-row">
        <label>
          ESPN league ID
          <input name="leagueId" inputMode="numeric" required placeholder="e.g. 12345678" />
        </label>
        <label>
          Current season
          <input name="season" inputMode="numeric" required defaultValue={2026} />
        </label>
      </div>
      <p className="field-help">
        The league ID is the number in your ESPN league URL:
        fantasy.espn.com/baseball/league?leagueId=<strong>this number</strong>.
      </p>

      <fieldset>
        <legend>Private league cookies</legend>
        <p className="field-help">
          Public leagues can sync with the ID and season alone. ESPN does not offer sign-in for
          other sites, so a private league also needs the <code>espn_s2</code> and <code>SWID</code>{" "}
          cookies from a member who is signed in at espn.com. Do not enter an ESPN password.
        </p>
        <p className="field-help">
          On a computer, open espn.com while signed in. In the browser tools, open Application
          (Chrome) or Storage (Firefox), then Cookies, then the espn.com site. Copy the value of{" "}
          <code>espn_s2</code> (a long string) and <code>SWID</code> (it includes curly braces).
          They are encrypted before they are stored, they are not written back into the page, and
          they are not written to the server log.
        </p>
        <label>
          espn_s2
          <input name="espnS2" type="password" autoComplete="off" spellCheck={false} />
        </label>
        <label>
          SWID
          <input name="swid" type="password" autoComplete="off" spellCheck={false} placeholder="{XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX}" />
        </label>
      </fieldset>

      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}

      <button className="sync-button" type="submit" disabled={pending}>
        {pending ? "Saving every season…" : "Sync every season"}
      </button>
      <p className="field-help">
        This saves every season ESPN still has for this league, then keeps those seasons on later
        syncs. A year ESPN does not return is left as it was already stored.
      </p>
    </form>
  );
}
