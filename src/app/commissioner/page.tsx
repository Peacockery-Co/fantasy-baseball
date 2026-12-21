import type { Metadata } from "next";
import Link from "next/link";
import { CommissionerSignIn } from "@/components/commissioner-sign-in";
import { ResyncButton } from "@/components/resync-button";
import { commissionerSignOutAction } from "@/app/commissioner-actions";
import { loadCurrentEspnLeague } from "@/lib/current-league";
import { readCommissionerSignedIn } from "@/lib/session";
import { parseMissedSeasons } from "@/lib/league-page";
import { commissionerConfigured, sessionSigningReady } from "@/lib/session-token";

export const metadata: Metadata = {
  title: "Commissioner",
};

export default async function CommissionerPage({
  searchParams,
}: {
  searchParams: Promise<{ missed?: string }>;
}) {
  if (!commissionerConfigured()) {
    return (
      <main className="page-container">
        <div className="page-container-inner">
          <section className="hero">
                        <h1>Commissioner</h1>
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
                        <h1>Commissioner</h1>
            <p className="lede">
              Sign in to manage the league. This password belongs to this site, not to ESPN.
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
  const missed = parseMissedSeasons((await searchParams).missed);

  return (
    <main className="page-container">
      <div className="page-container-inner">
        <section className="hero">
        <div className="league-heading">
          <div>
                        <h1>Commissioner</h1>
          </div>
          <form action={commissionerSignOutAction}>
            <button className="button-quiet" type="submit">
              Sign out
            </button>
          </form>
        </div>
        {missed.length > 0 ? (
          <p className="sample-banner" role="status">
            ESPN did not return {missed.join(", ")}. Seasons already saved were kept.
          </p>
        ) : null}
        {league ? (
          <>
            <p className="lede">
              {league.name}, {league.season}.
            </p>
            <p className="teams-links">
              <Link href="/drafts/2027/setup">2027 draft setup</Link>
            </p>
            <ResyncButton leagueId={league.id} />
          </>
        ) : (
          <p className="lede">No league has been synced from ESPN yet.</p>
        )}
      </section>
      </div>
    </main>
  );
}
