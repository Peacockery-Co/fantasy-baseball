"use client";

import { useState } from "react";

export function TeamLogo({
  src,
  fallback,
  longFallback = false,
}: {
  src: string | null;
  fallback: string;
  longFallback?: boolean;
}) {
  const [failed, setFailed] = useState(!src);

  if (failed || !src) {
    return (
      <span className={longFallback ? "sb-avatar is-long" : "sb-avatar"} aria-hidden="true">
        {fallback}
      </span>
    );
  }

  return (
    <img
      className="sb-logo"
      src={src}
      alt=""
      width={32}
      height={32}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}
