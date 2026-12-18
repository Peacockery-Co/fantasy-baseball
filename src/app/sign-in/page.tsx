import type { Metadata } from "next";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const query = await searchParams;
  const allowed = new Set([
    "This sign-in link is invalid or has expired.",
    "Set CREDENTIALS_ENCRYPTION_KEY before signing in.",
    "Could not start a session.",
  ]);
  const error = typeof query.error === "string" && allowed.has(query.error) ? query.error : null;

  return (
    <main className="page-container">
      <div className="page-container-inner">
        <section className="hero">
          <p className="kicker">Managers</p>
          <h1>Sign in</h1>
          <p className="lede">
            The commissioner sends a link to the email on your team. This sign-in is for this site.
            It does not use your ESPN password.
          </p>
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <SignInForm />
        </section>
      </div>
    </main>
  );
}
