"use client";

import { useActionState } from "react";
import { inviteManagerAction, type InviteState } from "@/app/manager-actions";

const initialState: InviteState = { error: null, link: null, notice: null };

export function InviteForm({
  teams,
}: {
  teams: { espnTeamId: number; name: string; ownerName: string }[];
}) {
  const [state, action, pending] = useActionState(inviteManagerAction, initialState);

  return (
    <form action={action} className="sync-form">
      <label>
        Team
        <select name="espnTeamId" required defaultValue="">
          <option value="" disabled>
            Choose a team
          </option>
          {teams.map((team) => (
            <option key={team.espnTeamId} value={team.espnTeamId}>
              {team.name} · {team.ownerName}
            </option>
          ))}
        </select>
      </label>
      <label>
        Manager email
        <input name="email" type="email" autoComplete="off" required placeholder="name@example.com" />
      </label>
      <p className="field-help">
        The link works once and expires in 7 days. It signs that person in as the team you pick.
      </p>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.notice ? <p role="status">{state.notice}</p> : null}
      {state.link ? (
        <label>
          Sign-in link
          <input readOnly value={state.link} onFocus={(event) => event.currentTarget.select()} />
        </label>
      ) : null}
      <button className="sync-button" type="submit" disabled={pending || teams.length === 0}>
        {pending ? "Creating link…" : "Create sign-in link"}
      </button>
    </form>
  );
}
