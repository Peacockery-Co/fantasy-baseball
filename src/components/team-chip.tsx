import Link from "next/link";
import { badgeColor, teamNameAbbrev } from "@/lib/present";

export function TeamChip({
  name,
  teamId,
  href,
}: {
  name: string;
  teamId: number;
  href?: string | null;
}) {
  const label = name.trim() || `Team ${teamId}`;
  const chip = (
    <span className="badge" style={{ background: badgeColor(teamId) }} aria-hidden="true">
      {teamNameAbbrev(label)}
    </span>
  );
  if (href) {
    return (
      <Link href={href} className="team-chip" title={label}>
        {chip}
        <span className="sr-only">{label}</span>
      </Link>
    );
  }
  return (
    <span className="team-chip" title={label}>
      {chip}
      <span className="sr-only">{label}</span>
    </span>
  );
}
