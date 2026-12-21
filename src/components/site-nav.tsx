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

export function SiteNav() {
  const pathname = usePathname();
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
    </nav>
  );
}
