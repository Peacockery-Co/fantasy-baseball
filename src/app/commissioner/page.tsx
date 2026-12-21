import type { Metadata } from "next";
import Link from "next/link";
import { CommissionerSignIn } from "@/components/commissioner-sign-in";
import { InviteForm } from "@/components/invite-form";
import { commissionerSignOutAction } from "@/app/manager-actions";
import { loadCurrentEspnLeague } from "@/lib/current-league";
import { readCommissionerSignedIn } from "@/lib/session";
import { commissionerConfigured, sessionSigningReady } from "@/lib/session-token";

export const metadata: Metadata = {
  title: "Invite managers",
};

export default async function CommissionerPage() {
  if (!commissionerConfigured()) {
    return (
      <main className="page-container">
        <div className="page-container-inner">
          <section className="hero">
            <p className="kicker">Commissioner</p>
            <h1>Invite managers</h1>
            <p className="lede">
              Commissioner sign-in is not configured. Set <code>COMMISSIONER_PASSWORD</code> in the
              environment, then reload this page.
            </p>
          </section>
        </div>
      </main>
    );
  }

  const signedIn = await readCommissionerSignedIn();
  if (!signedIn) {
    return (
      <main className="page-container">
        <div className="page-container-inner">
          <section className="hero">
            <p className="kicker">Commissioner</p>
            <h1>Invite managers</h1>
            <p className="lede">
              Sign in to send a manager to their team. This password belongs to this site, not to ESPN.
            </p>
            {sessionSigningReady() ? null : (
              <p className="form-error" role="alert">
                Set <code>CREDENTIALS_ENCRYPTION_KEY</code> before signing in. Sessions are signed with
                that key.
              </p>
            )}
            <CommissionerSignIn />
          </section>
        </div>
      </main>
    );
  }

  const league = await loadCurrentEspnLeague();

  return (
    <main className="page-container">
      <div className="page-container-inner">
        <section className="hero">
        <div className="league-heading">
          <div>
            <p className="kicker">Commissioner</p>
            <h1>Invite managers</h1>
          </div>
          <form action={commissionerSignOutAction}>
            <button className="button-quiet" type="submit">
              Sign out
            </button>
          </form>
        </div>
        {league ? (
          <>
            <p className="lede">
              {league.name}, {league.season}. The manager lands on this season&apos;s team.
            </p>
            <p className="teams-links">
              <Link href="/drafts/2027/setup">2027 draft setup</Link>
            </p>
            <InviteForm teams={league.teams} />
          </>
        ) : (
          <p className="lede">Sync a league before inviting managers. Sample leagues cannot be invited.</p>
        )}
      </section>
      </div>
    </main>
  );
}
