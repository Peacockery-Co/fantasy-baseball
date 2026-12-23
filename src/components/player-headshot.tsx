"use client";

import { useState } from "react";
import { playerHeadshotUrl } from "@/lib/player-headshot";

function MissingHeadshot() {
  return (
    <span className="player-headshot is-missing" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="44" height="44" focusable="false">
        <circle cx="16" cy="12" r="6" />
        <path d="M6 28c1.6-6 5.2-9 10-9s8.4 3 10 9" />
      </svg>
    </span>
  );
}

export function PlayerHeadshot({ playerId }: { playerId: number }) {
  const src = playerHeadshotUrl(playerId);
  const [failed, setFailed] = useState(src == null);

  if (failed || src == null) return <MissingHeadshot />;

  return (
    <img
      className="player-headshot"
      src={src}
      alt=""
      width={44}
      height={44}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

export function PlayerName({
  playerId,
  name,
  detail,
}: {
  playerId: number;
  name: string;
  detail?: string;
}) {
  return (
    <span className="player-cell">
      <PlayerHeadshot playerId={playerId} />
      <span className="player-cell-text">
        <strong>{name}</strong>
        {detail ? <span>{detail}</span> : null}
      </span>
    </span>
  );
}
