"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getEspnStatus, type Failure } from "@/lib/fba-trades";
import { rememberTeam } from "@/lib/team-choice";

const INSTALL_URL = process.env.NEXT_PUBLIC_FBA_EXTENSION_URL;

/** Signs this browser in to a team using the FBA Trades extension and the person's ESPN login. */
export function EspnConnect({ leagueId }: { leagueId: number }) {
  const router = useRouter();
  const [failure, setFailure] = useState<Failure | null>(null);
  const [checking, setChecking] = useState(true);

  const connect = useCallback(async () => {
    const status = await getEspnStatus(leagueId);
    if (status.ok) {
      rememberTeam(status.teamId);
      router.refresh();
      return;
    }
    setFailure(status);
    setChecking(false);
  }, [leagueId, router]);

  // Check on arrival, and again when they come back from installing or from ESPN.
  useEffect(() => {
    void connect();
    const onFocus = () => void connect();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [connect]);

  if (checking || !failure) return <p className="lede">Checking your ESPN connection…</p>;

  const missing = failure.code === "NOT_INSTALLED";

  return (
    <>
      <p className="lede">Sign in with ESPN to see your team and make trades. Use Chrome on a computer.</p>
      <ol className="connect-steps">
        <li>
          Add the FBA Trades extension to Chrome.{" "}
          {INSTALL_URL ? (
            <a href={INSTALL_URL} target="_blank" rel="noreferrer">
              Get the extension
            </a>
          ) : (
            "Ask the commissioner for a copy."
          )}
        </li>
        <li>
          Sign in to ESPN in the same browser.{" "}
          <a href="https://www.espn.com/fantasy/" target="_blank" rel="noreferrer">
            Open ESPN
          </a>
        </li>
        <li>Come back here and reload. Your team appears on its own.</li>
      </ol>
      {missing ? null : (
        <p className="form-error" role="alert">
          {failure.code === "LEAGUE_NOT_ALLOWED" ? "Update the FBA Trades extension, then try again." : failure.message}
        </p>
      )}
      <div className="button-row">
        <button
          className="sync-button"
          type="button"
          onClick={() => {
            // A newly added extension only reaches pages loaded after it.
            if (missing) window.location.reload();
            else {
              setChecking(true);
              void connect();
            }
          }}
        >
          Connect
        </button>
        <a href="/privacy">Privacy policy</a>
      </div>
    </>
  );
}
