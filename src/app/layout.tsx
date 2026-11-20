import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Peacockery Fantasy Baseball",
    template: "%s · Peacockery",
  },
  description: "Sync an ESPN fantasy baseball league and review standings, rosters, and scoreboards.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="site-header-inner">
            <Link className="wordmark" href="/">
              Peacockery
            </Link>
            <span>Fantasy baseball</span>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          Peacockery reads public league data, or a private league you connect, from ESPN&apos;s
          unofficial fantasy API. It is not affiliated with ESPN and does not use ESPN logos.
        </footer>
      </body>
    </html>
  );
}
