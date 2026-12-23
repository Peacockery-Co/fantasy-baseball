"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  getTradeLeague,
  sendTrade,
  type Failure,
  type OpenTrade,
  type TradeLeague,
  type TradeRequest,
} from "@/lib/fba-trades";
import { PlayerName } from "@/components/player-headshot";
import { rememberTeam } from "@/lib/team-choice";

const INSTALL_URL = process.env.NEXT_PUBLIC_FBA_EXTENSION_URL;

type Load = { state: "loading" } | { state: "ready"; league: TradeLeague } | { state: "failed"; failure: Failure };
type Notice = { tone: "status" | "error"; text: string };

function when(value: number | string | null): string | null {
  if (value == null) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

const DONE: Record<TradeRequest["action"], string> = {
  propose: "Trade sent to ESPN.",
  accept: "Trade accepted.",
  decline: "Trade declined.",
  cancel: "Offer canceled.",
};

/**
 * Trades go through the FBA Trades Chrome extension, using the manager's own ESPN login.
 * ESPN is the source of truth, so the league is read again after every action.
 */
export function TradeDesk({ leagueId, expectedTeamId }: { leagueId: number; expectedTeamId: number | null }) {
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const refresh = useCallback(async () => {
    const result = await getTradeLeague(leagueId);
    setLoad(result.ok ? { state: "ready", league: result } : { state: "failed", failure: result });
  }, [leagueId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function run(request: TradeRequest): Promise<boolean> {
    setBusy(true);
    setNotice(null);
    const result = await sendTrade(request);
    if (result.ok) setNotice({ tone: "status", text: DONE[result.action] });
    else if (result.code === "UNKNOWN_RESULT") {
      setNotice({
        tone: "error",
        text: "We can't tell whether ESPN got that. Check Pending Moves on ESPN before doing anything else.",
      });
    } else if (result.code !== "USER_CANCELED") setNotice({ tone: "error", text: result.message });
    await refresh();
    setBusy(false);
    // Clear the picks after an unknown result too, so it can't be resent with one click.
    return result.ok || result.code === "UNKNOWN_RESULT";
  }

  if (load.state === "loading") return <p className="field-help">Checking your ESPN connection…</p>;

  const retry = (
    <button
      className="button-quiet"
      type="button"
      onClick={() => {
        setLoad({ state: "loading" });
        void refresh();
      }}
    >
      Check again
    </button>
  );

  if (load.state === "failed") {
    return (
      <div className="trade-desk">
        {notice ? <NoticeLine notice={notice} /> : null}
        <Problem failure={load.failure} />
        <div className="button-row">{retry}</div>
      </div>
    );
  }

  const { league } = load;
  if (!league.trading) return <p className="empty-copy">Trading from this site is not turned on for this league yet.</p>;
  if (expectedTeamId !== null && league.teamId !== expectedTeamId) {
    const other = league.teams.find((team) => team.id === league.teamId)?.name ?? "another team";
    return (
      <div className="trade-desk">
        <p className="empty-copy">
          Your ESPN login owns {other}. Trades are available on your own team’s page.
        </p>
        <div className="button-row">
          <button
            className="sync-button"
            type="button"
            onClick={() => {
              rememberTeam(league.teamId);
              router.refresh();
            }}
          >
            Show my team
          </button>
          {retry}
        </div>
      </div>
    );
  }

  return (
    <div className="trade-desk">
      <p className="league-meta">
        Connected to {league.leagueName} on ESPN. You approve every trade in the extension before it is sent.{" "}
        <a href="/privacy">Privacy policy</a>
      </p>
      {notice ? <NoticeLine notice={notice} /> : null}

      <h3>Pending trades</h3>
      {league.trades.length === 0 ? (
        <p className="empty-copy">No pending trades involve your team.</p>
      ) : (
        <ul className="trade-list">
          {league.trades.map((trade) => (
            <TradeCard key={trade.id} trade={trade} league={league} leagueId={leagueId} busy={busy} run={run} />
          ))}
        </ul>
      )}
      <div className="button-row">{retry}</div>

      <h3>Propose a trade</h3>
      <ProposeForm league={league} leagueId={leagueId} busy={busy} run={run} />
    </div>
  );
}

function NoticeLine({ notice }: { notice: Notice }) {
  return notice.tone === "error" ? (
    <p className="form-error" role="alert">
      {notice.text}
    </p>
  ) : (
    <p role="status">{notice.text}</p>
  );
}

function Problem({ failure }: { failure: Failure }) {
  if (failure.code === "NOT_INSTALLED") {
    return (
      <p className="empty-copy">
        To trade from here, add the FBA Trades extension to Chrome on a computer, then reload this page.{" "}
        {INSTALL_URL ? (
          <a href={INSTALL_URL} target="_blank" rel="noreferrer">
            Get the extension
          </a>
        ) : (
          "Ask the commissioner for a copy."
        )}
      </p>
    );
  }
  if (failure.code === "ESPN_LOGGED_OUT") {
    return (
      <p className="empty-copy">
        {failure.message}{" "}
        <a href="https://www.espn.com/fantasy/" target="_blank" rel="noreferrer">
          Open ESPN
        </a>
      </p>
    );
  }
  if (failure.code === "LEAGUE_NOT_ALLOWED") {
    return <p className="empty-copy">Trading from this site is not turned on for this league yet.</p>;
  }
  if (failure.code === "BAD_REQUEST") {
    return <p className="empty-copy">Update the FBA Trades extension, then reload this page.</p>;
  }
  return (
    <p className="form-error" role="alert">
      {failure.message}
    </p>
  );
}

type ActionProps = {
  league: TradeLeague;
  leagueId: number;
  busy: boolean;
  run: (request: TradeRequest) => Promise<boolean>;
};

function TradeCard({ trade, league, leagueId, busy, run }: ActionProps & { trade: OpenTrade }) {
  const teams = new Map(league.teams.map((team) => [team.id, team.name]));
  const players = new Map(league.teams.flatMap((team) => team.players.map((p) => [p.id, p.name] as const)));
  const others = [...new Set(trade.items.flatMap((i) => [i.fromTeamId, i.toTeamId]))]
    .filter((id) => id !== league.teamId)
    .map((id) => teams.get(id) ?? `Team ${id}`)
    .join(", ");
  const sending = trade.items.filter((i) => i.fromTeamId === league.teamId);
  const receiving = trade.items.filter((i) => i.toTeamId === league.teamId);
  const processes = when(trade.processDate);
  const expires = when(trade.expirationDate);

  const status =
    trade.stage === "review"
      ? `Accepted, in review${processes ? `. Players move ${processes}` : ""}`
      : `${trade.proposedByMe ? "Waiting for their answer" : "Waiting for your answer"}${expires ? `. Expires ${expires}` : ""}`;
  const title =
    trade.stage === "review" ? `Trade with ${others}` : trade.proposedByMe ? `Offer to ${others}` : `Offer from ${others}`;

  const act = (action: "accept" | "decline" | "cancel") => void run({ action, leagueId, tradeId: trade.id });

  return (
    <li className="trade-card">
      <h3>{title}</h3>
      <p className="field-help">{status}</p>
      <div className="trade-sides">
        {[
          { label: "You send", items: sending },
          { label: "You receive", items: receiving },
        ].map((side) => (
          <div key={side.label}>
            <h4>{side.label}</h4>
            <ul>
              {side.items.map((item) => (
                <li key={item.playerId}>
                  <PlayerName
                    playerId={item.playerId}
                    name={players.get(item.playerId) ?? `Player ${item.playerId}`}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {trade.stage === "proposed" ? (
        <div className="button-row">
          {trade.proposedByMe ? (
            <button className="button-quiet" type="button" disabled={busy} onClick={() => act("cancel")}>
              Cancel offer
            </button>
          ) : (
            <>
              <button className="sync-button" type="button" disabled={busy} onClick={() => act("accept")}>
                Accept
              </button>
              <button className="button-quiet" type="button" disabled={busy} onClick={() => act("decline")}>
                Decline
              </button>
            </>
          )}
        </div>
      ) : null}
    </li>
  );
}

function ProposeForm({ league, leagueId, busy, run }: ActionProps) {
  const mine = league.teams.find((team) => team.id === league.teamId);
  const others = league.teams.filter((team) => team.id !== league.teamId);
  const [withTeamId, setWithTeamId] = useState<number | null>(null);
  const [send, setSend] = useState<number[]>([]);
  const [receive, setReceive] = useState<number[]>([]);
  const [comment, setComment] = useState("");
  const partner = others.find((team) => team.id === withTeamId) ?? null;

  // Drop picks for players who left a roster since they were chosen.
  const sending = send.filter((id) => mine?.players.some((p) => p.id === id));
  const receiving = receive.filter((id) => partner?.players.some((p) => p.id === id));
  const uneven = sending.length !== receiving.length;
  const ready = partner !== null && sending.length > 0 && !uneven;

  const toggle = (list: number[], id: number) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  async function submit() {
    if (!ready) return;
    const sent = await run({
      action: "propose",
      leagueId,
      withTeamId: partner.id,
      send: sending,
      receive: receiving,
      comment,
    });
    if (sent) {
      setSend([]);
      setReceive([]);
      setComment("");
    }
  }

  return (
    <form
      className="sync-form"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <label>
        Trade with
        <select
          value={withTeamId ?? ""}
          onChange={(event) => {
            setWithTeamId(event.target.value ? Number(event.target.value) : null);
            setReceive([]);
          }}
        >
          <option value="">Choose a team</option>
          {others.map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
        </select>
      </label>
      {partner && mine ? (
        <>
          <div className="trade-sides">
            <PlayerPicker legend="You send" players={mine.players} chosen={sending} onToggle={(id) => setSend(toggle(sending, id))} />
            <PlayerPicker
              legend="You receive"
              players={partner.players}
              chosen={receiving}
              onToggle={(id) => setReceive(toggle(receiving, id))}
            />
          </div>
          <label>
            Message (optional)
            <input value={comment} maxLength={500} onChange={(event) => setComment(event.target.value)} />
          </label>
          {uneven && sending.length > 0 && receiving.length > 0 ? (
            <p className="field-help">Pick the same number of players on each side. For uneven trades, use ESPN.</p>
          ) : null}
          <div className="button-row">
            <button className="sync-button" type="submit" disabled={busy || !ready}>
              {busy ? "Waiting for the extension…" : "Review trade"}
            </button>
          </div>
        </>
      ) : null}
    </form>
  );
}

function PlayerPicker({
  legend,
  players,
  chosen,
  onToggle,
}: {
  legend: string;
  players: { id: number; name: string }[];
  chosen: number[];
  onToggle: (id: number) => void;
}) {
  return (
    <fieldset className="trade-picker">
      <legend>{legend}</legend>
      {players.map((player) => (
        <label key={player.id}>
          <input type="checkbox" checked={chosen.includes(player.id)} onChange={() => onToggle(player.id)} />
          <PlayerName playerId={player.id} name={player.name} />
        </label>
      ))}
    </fieldset>
  );
}
