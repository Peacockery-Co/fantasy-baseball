"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS: {
  href: string;
  label: string;
  paths: string[];
  active?: (pathname: string) => boolean;
}[] = [
  { href: "/", label: "Home", paths: ["/"] },
  { href: "/me", label: "My Team", paths: ["/me"] },
  {
    href: "/scoreboard",
    label: "Scoreboard",
    paths: ["/scoreboard"],
    active: (pathname) => pathname.endsWith("/scoreboard"),
  },
  { href: "/records", label: "League", paths: ["/records", "/awards", "/history"] },
  { href: "/drafts", label: "Drafts", paths: ["/drafts"] },
];

export function SiteNav({ managerSignedIn = false }: { managerSignedIn?: boolean }) {
  const pathname = usePathname();
  const account = managerSignedIn
    ? { href: "/me#team-settings", label: "Account", paths: [] as string[] }
    : { href: "/sign-in", label: "Sign in", paths: ["/sign-in"] };
  const accountCurrent = account.paths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  return (
    <nav className="site-nav" aria-label="Site">
      {LINKS.map((link) => {
        const current =
          link.paths.some((path) => pathname === path || pathname.startsWith(`${path}/`)) ||
          (link.active?.(pathname) ?? false);
        return (
          <Link key={link.href} href={link.href} aria-current={current ? "page" : undefined}>
            {link.label}
          </Link>
        );
      })}
      <Link
        className="nav-account"
        href={account.href}
        aria-label={account.label}
        aria-current={accountCurrent ? "page" : undefined}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="8" r="3.25" />
          <path d="M5.5 19.25c1.15-3.05 3.45-4.5 6.5-4.5s5.35 1.45 6.5 4.5" />
        </svg>
      </Link>
    </nav>
  );
}
