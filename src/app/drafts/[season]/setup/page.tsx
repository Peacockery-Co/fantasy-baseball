import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { clearKeeperAction, editPlayerAction } from "@/app/draft-setup-actions";
import { CommissionerSignIn } from "@/components/commissioner-sign-in";
import {
  CreateDraftForm,
  GoLiveForm,
  ImportForms,
  KeeperForm,
  OrderEditor,
  ScribeForm,
  TradeForm,
} from "@/components/draft-setup-panel";
import { DRAFT_POSITIONS } from "@/lib/draft-board-view";
import { loadCurrentEspnLeague } from "@/lib/current-league";
import { prisma } from "@/lib/db";
import { loadSetupDraft, previousDraftOrder, searchSetupPlayers, type SetupDraftView } from "@/lib/draft-setup-store";
import { readCommissionerSignedIn } from "@/lib/session";
import { commissionerConfigured, sessionSigningReady } from "@/lib/session-token";

type Search = { q?: string; notice?: string };

export async function generateMetadata({ params }: { params: Promise<{ season: string }> }): Promise<Metadata> {
  const { season } = await params;
  return { title: `${season} draft setup` };
}

function yearOf(value: string): number | null {
  const season = Number(value);
  if (!Number.isInteger(season) || season < 2000 || season > 2100) return null;
  return season;
}

export default async function DraftSetupPage({
  params,
  searchParams,
}: {
  params: Promise<{ season: string }>;
  searchParams: Promise<Search>;
}) {
  const { season: raw } = await params;
  const season = yearOf(raw);
  if (!season) notFound();
  const query = await searchParams;
  const notice = query.notice?.startsWith("Imported ") ? query.notice : null;

  if (!commissionerConfigured()) {
    return (
      <main className="page-container">
        <div className="page-container-inner">
          <section className="hero">
            <p className="kicker">Commissioner</p>
            <h1>{season} draft setup</h1>
            <p className="lede">
              Commissioner sign-in is not configured. Set <code>COMMISSIONER_PASSWORD</code> in the
              environment, then reload this page.
            </p>
          </section>
        </div>
      </main>
    );
  }

  if (!(await readCommissionerSignedIn())) {
    return (
      <main className="page-container">
        <div className="page-container-inner">
          <section className="hero">
            <p className="kicker">Commissioner</p>
            <h1>{season} draft setup</h1>
            <p className="lede">Sign in with the commissioner password to set the order, keepers, and trades.</p>
            {sessionSigningReady() ? null : (
              <p className="form-error" role="alert">
                Set <code>CREDENTIALS_ENCRYPTION_KEY</code> before signing in. Sessions are signed with
                that key.
              </p>
            )}
            <CommissionerSignIn next={`/drafts/${season}/setup`} />
          </section>
        </div>
      </main>
    );
  }

  const [draft, previous, players, accounts, league] = await Promise.all([
    loadSetupDraft(season),
    previousDraftOrder(season),
    searchSetupPlayers(query.q ?? ""),
    prisma.manager.findMany({
      orderBy: { email: "asc" },
      select: { id: true, email: true, espnLeagueId: true, espnTeamId: true },
    }),
    loadCurrentEspnLeague(),
  ]);
  const locked = draft != null && draft.status !== "setup";
  const scribeIds = new Set(draft?.scribes.map((scribe) => scribe.managerId) ?? []);

  return (
    <main className="page-container">
      <div className="page-container-inner">
        <section className="hero">
          <p className="kicker">Commissioner</p>
          <h1>{season} draft setup</h1>
          <p className="lede">
            {draft
              ? `Status: ${draft.status}. Version ${draft.version}.`
              : "Create the draft from last year’s round 1 order, then add keepers and pick trades."}
          </p>
          <p className="teams-links">
            <Link href="/drafts">Draft board</Link>
            <Link href="/commissioner">Invites</Link>
          </p>
          {notice ? <p role="status">{notice}</p> : null}
        </section>

        {!draft ? (
          <section className="hero">
            <h2>Create draft</h2>
            {previous.length ? (
              <CreateDraftForm season={season} order={previous} />
            ) : (
              <p className="lede">Seed an earlier draft before creating {season}.</p>
            )}
          </section>
        ) : (
          <div className="setup-stack">
            {locked ? (
              <p className="lede" role="status">
                This draft is {draft.status}. Setup changes are closed.
                {draft.status === "live" || draft.status === "complete" ? (
                  <>
                    {" "}
                    <Link href={season === 2026 ? "/drafts" : `/drafts?season=${season}`}>Open the board</Link>.
                  </>
                ) : null}
              </p>
            ) : null}

            <section className="hero">
              <h2>Draft order</h2>
              <p className="field-help">Drag a manager, or use the buttons. Saving rebuilds every empty slot.</p>
              <OrderEditor key={draft.managers.join()} draft={draft} />
            </section>

            <section className="hero">
              <h2>Keepers</h2>
              <KeeperList draft={draft} locked={locked} />
            </section>

            <section className="hero">
              <h2>Pick trades</h2>
              <p className="field-help">A trade moves who owns a pick. It cannot move a pick that already has a player.</p>
              {locked ? <TradeSummary draft={draft} /> : <TradeForm draft={draft} />}
            </section>

            <section className="hero">
              <h2>Players</h2>
              {locked ? null : <ImportForms season={season} />}
              <form className="sync-form" method="get">
                <label>
                  Search players
                  <input name="q" defaultValue={query.q ?? ""} placeholder="Last name" />
                </label>
                <button className="button-quiet" type="submit">
                  Search
                </button>
              </form>
              <div className="setup-table">
                {players.map((player) => (
                  <form key={player.id} className="setup-player" action={editPlayerAction}>
                    <input type="hidden" name="season" value={season} />
                    <input type="hidden" name="playerId" value={player.id} />
                    <input type="hidden" name="q" value={query.q ?? ""} />
                    <span>
                      {player.fullName}
                      {player.manualEdit ? " · edited" : ""}
                    </span>
                    <select name="position" aria-label={`Position for ${player.fullName}`} defaultValue={player.position}>
                      {DRAFT_POSITIONS.map((position) => (
                        <option key={position} value={position}>
                          {position}
                        </option>
                      ))}
                    </select>
                    <input
                      name="mlbTeam"
                      aria-label={`MLB team for ${player.fullName}`}
                      defaultValue={player.mlbTeam ?? ""}
                      maxLength={4}
                    />
                    <button className="button-quiet" type="submit" disabled={locked}>
                      Save
                    </button>
                  </form>
                ))}
              </div>
            </section>

            <section className="hero">
              <h2>Scribes</h2>
              <p className="field-help">A scribe can enter picks once the draft is live. They need a manager sign-in first.</p>
              {accounts.length === 0 ? <p className="lede">No managers have signed in yet.</p> : null}
              <ul className="setup-keepers">
                {accounts
                  .filter((account) => !league || account.espnLeagueId === league.espnLeagueId)
                  .map((account) => {
                    const team = league?.teams.find((entry) => entry.espnTeamId === account.espnTeamId);
                    const granted = scribeIds.has(account.id);
                    return (
                      <li key={account.id} className="setup-keeper">
                        <span>
                          {team?.ownerName ?? account.email}
                          <span className="field-help"> {account.email}</span>
                        </span>
                        <ScribeForm
                          season={season}
                          managerId={account.id}
                          granted={granted}
                          locked={locked}
                        />
                      </li>
                    );
                  })}
              </ul>
            </section>

            <section className="hero">
              <h2>Go live</h2>
              <GoLiveForm draft={draft} />
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

function KeeperList({ draft, locked }: { draft: SetupDraftView; locked: boolean }) {
  const keepers = draft.slots.filter((slot) => slot.keeper);
  return (
    <>
      {locked ? null : <KeeperForm draft={draft} />}
      {keepers.length ? (
        <ul className="setup-keepers">
          {keepers.map((slot) => (
            <li key={slot.id} className="setup-keeper">
              <span>
                {slot.currentManager}, round {slot.round}, pick {slot.overall}: {slot.player}
              </span>
              {locked ? null : (
                <form action={clearKeeperAction}>
                  <input type="hidden" name="season" value={draft.season} />
                  <input type="hidden" name="overall" value={slot.overall} />
                  <button className="button-quiet" type="submit">
                    Remove
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      ) : locked ? (
        <p className="field-help">No keepers.</p>
      ) : null}
    </>
  );
}

function TradeSummary({ draft }: { draft: SetupDraftView }) {
  if (draft.trades.length === 0) return <p className="field-help">No pick trades.</p>;
  return (
    <ul className="setup-checks">
      {draft.trades.map((trade) => (
        <li key={trade.id}>
          {trade.name}: {trade.summary}
        </li>
      ))}
    </ul>
  );
}
