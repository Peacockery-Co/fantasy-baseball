import type { Metadata } from "next";
import { Bebas_Neue, Geist, Roboto } from "next/font/google";
import Link from "next/link";
import { SiteNav } from "@/components/site-nav";
import { readManagerId } from "@/lib/session";
import "./globals.css";
import { cn } from "@/lib/utils";

const display = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
});

const sans = Roboto({
  subsets: ["latin"],
  variable: "--font-sans",
});

const heading = Geist({
  subsets: ["latin"],
  variable: "--font-heading",
});

export const metadata: Metadata = {
  title: {
    default: "FBA",
    template: "%s · FBA",
  },
  description: "Team records, standings, rosters, and scoreboards for the league.",
};

export const dynamic = "force-dynamic";

/** A full-history sync reads every season ESPN still has for this league. */
export const maxDuration = 300;

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const managerSignedIn = (await readManagerId()) !== null;
  return (
    <html lang="en" className={cn(display.variable, sans.variable, heading.variable, "font-sans")}>
      <body>
        <a className="skip-link" href="#content">
          Skip to content
        </a>
        <header className="site-header">
          <div className="site-header-inner">
            <Link className="logo-link" href="/" aria-label="FBA">
              <img src="/fba-logo.png" alt="" width={299} height={93} />
            </Link>
            <SiteNav managerSignedIn={managerSignedIn} />
          </div>
        </header>
        <div id="content">{children}</div>
      </body>
    </html>
  );
}
