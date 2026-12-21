"use client";

import { useActionState, useState, type DragEvent } from "react";
import {
  createDraftAction,
  goLiveAction,
  importCsvAction,
  importMlbAction,
  placeKeeperAction,
  saveOrderAction,
  scribeAction,
  tradeAction,
  type SetupState,
} from "@/app/draft-setup-actions";
import type { SetupDraftView } from "@/lib/draft-setup-store";

const initial: SetupState = { error: null, notice: null };

function Alert({ state }: { state: SetupState }) {
  if (!state.error) return null;
  return (
    <p className="form-error" role="alert">
      {state.error}
    </p>
  );
}

export function CreateDraftForm({ season, order }: { season: number; order: readonly string[] }) {
  const [state, action, pending] = useActionState(createDraftAction, initial);
  return (
    <form action={action} className="sync-form">
      <input type="hidden" name="season" value={season} />
      <p className="field-help">Round 1 order copied from the previous draft: {order.join(", ")}.</p>
      <Alert state={state} />
      <button className="sync-button" type="submit" disabled={pending || order.length < 2}>
        {pending ? "Creating…" : `Create the ${season} draft`}
      </button>
    </form>
  );
}

export function OrderEditor({ draft }: { draft: SetupDraftView }) {
  const [order, setOrder] = useState(draft.managers);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [state, action, pending] = useActionState(saveOrderAction, initial);
  const locked = draft.status !== "setup";

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setOrder(next);
  }

  function drop(index: number) {
    if (dragFrom == null || dragFrom === index) return;
    const next = [...order];
    const [item] = next.splice(dragFrom, 1);
    next.splice(index, 0, item);
    setOrder(next);
    setDragFrom(null);
  }

  return (
    <form action={action} className="sync-form">
      <input type="hidden" name="season" value={draft.season} />
      <ol className="setup-order">
        {order.map((name, index) => (
          <li
            key={name}
            draggable={!locked}
            onDragStart={(event: DragEvent<HTMLLIElement>) => {
              event.dataTransfer.effectAllowed = "move";
              setDragFrom(index);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => drop(index)}
          >
            <input type="hidden" name="manager" value={name} />
            <span>
              {index + 1}. {name}
            </span>
            <span className="field-help">{draft.keepersByManager[name] ?? 0} of 5 keepers</span>
            <button className="button-quiet" type="button" onClick={() => move(index, -1)} disabled={locked || index === 0}>
              Move up
            </button>
            <button
              className="button-quiet"
              type="button"
              onClick={() => move(index, 1)}
              disabled={locked || index === order.length - 1}
            >
              Move down
            </button>
          </li>
        ))}
      </ol>
      <Alert state={state} />
      <button className="sync-button" type="submit" disabled={locked || pending}>
        {pending ? "Saving…" : "Save order"}
      </button>
    </form>
  );
}

export function KeeperForm({ draft }: { draft: SetupDraftView }) {
  const [state, action, pending] = useActionState(placeKeeperAction, initial);
  return (
    <div className="setup-stack">
      <form action={action} className="sync-form">
        <input type="hidden" name="season" value={draft.season} />
        <label>
          Manager
          <select name="manager" required defaultValue={draft.managers[0]}>
            {draft.managers.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Round
          <input name="round" type="number" min={1} max={draft.rounds} required defaultValue={1} />
        </label>
        <label>
          Player
          <input name="player" required placeholder="Full name, as imported" autoComplete="off" />
        </label>
        <p className="field-help">The keeper goes in the pick this manager owns in that round.</p>
        <Alert state={state} />
        <button className="sync-button" type="submit" disabled={draft.status !== "setup" || pending}>
          {pending ? "Saving…" : "Add keeper"}
        </button>
      </form>
    </div>
  );
}

export function TradeForm({ draft }: { draft: SetupDraftView }) {
  const [state, action, pending] = useActionState(tradeAction, initial);
  return (
    <form action={action} className="sync-form">
      <input type="hidden" name="season" value={draft.season} />
      <label>
        Trade name
        <input name="name" required placeholder="Headline player, such as Soderstrom" />
      </label>
      {[0, 1, 2, 3].map((row) => (
        <div className="field-row" key={row}>
          <label>
            Pick number {row === 0 ? "" : "(optional)"}
            <input name="overall" type="number" min={1} max={draft.managers.length * draft.rounds} required={row === 0} />
          </label>
          <label>
            New owner
            <select name="to" defaultValue="" required={row === 0}>
              <option value="">{row === 0 ? "Choose" : "None"}</option>
              {draft.managers.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
      ))}
      <Alert state={state} />
      <button className="sync-button" type="submit" disabled={draft.status !== "setup" || pending}>
        {pending ? "Saving…" : "Record trade"}
      </button>
      {draft.trades.length ? (
        <ul className="setup-checks">
          {draft.trades.map((trade) => (
            <li key={trade.id}>
              {trade.name}: {trade.summary}
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}

export function ImportForms({ season }: { season: number }) {
  const [mlb, importMlb, mlbPending] = useActionState(importMlbAction, initial);
  const [csv, importCsv, csvPending] = useActionState(importCsvAction, initial);
  return (
    <div className="setup-stack">
      <form action={importMlb} className="sync-form">
        <input type="hidden" name="season" value={season} />
        <input type="hidden" name="playerSeason" value={season} />
        <p className="field-help">Pitchers come in as SP. Outfielders come in as OF. A later edit is kept if you import again.</p>
        <Alert state={mlb} />
        <button className="sync-button" type="submit" disabled={mlbPending}>
          {mlbPending ? "Importing…" : `Import ${season} MLB players`}
        </button>
      </form>
      <form action={importCsv} className="sync-form">
        <input type="hidden" name="season" value={season} />
        <label>
          CSV
          <textarea name="csv" rows={5} placeholder={"name,position,team\nBryan Woo,SP,SEA"} />
        </label>
        <Alert state={csv} />
        <button className="button-quiet" type="submit" disabled={csvPending}>
          {csvPending ? "Importing…" : "Import CSV"}
        </button>
      </form>
    </div>
  );
}

export function ScribeForm({
  season,
  managerId,
  granted,
  locked,
}: {
  season: number;
  managerId: string;
  granted: boolean;
  locked: boolean;
}) {
  const [state, action, pending] = useActionState(scribeAction, initial);
  return (
    <form action={action}>
      <input type="hidden" name="season" value={season} />
      <input type="hidden" name="managerId" value={managerId} />
      <input type="hidden" name="granted" value={granted ? "false" : "true"} />
      <Alert state={state} />
      <button className="button-quiet" type="submit" disabled={locked || pending}>
        {pending ? "Saving…" : granted ? "Remove scribe" : "Make scribe"}
      </button>
    </form>
  );
}

export function GoLiveForm({ draft }: { draft: SetupDraftView }) {
  const [state, action, pending] = useActionState(goLiveAction, initial);
  return (
    <form action={action} className="sync-form">
      <input type="hidden" name="season" value={draft.season} />
      <ul className="setup-checks">
        {draft.checks.map((check) => (
          <li key={check.id} data-ready={check.ready ? "true" : "false"}>
            {check.ready ? "Ready" : "Needed"}: {check.label}
          </li>
        ))}
      </ul>
      <Alert state={state} />
      <button className="sync-button" type="submit" disabled={!draft.ready || pending}>
        {draft.status === "live" ? "Draft is live" : pending ? "Opening…" : "Go live"}
      </button>
    </form>
  );
}

