"use client";

import { useActionState } from "react";
import { resyncLeagueAction, type ActionState } from "@/app/actions";

const initialState: ActionState = { error: null };

export function ResyncButton({ leagueId }: { leagueId: string }) {
  const [state, action, pending] = useActionState(resyncLeagueAction, initialState);

  return (
    <form action={action} className="resync-form">
      <input type="hidden" name="leagueId" value={leagueId} />
      <button type="submit" className="resync-button" disabled={pending}>
        {pending ? "Saving every season…" : "Re-sync all seasons"}
      </button>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
