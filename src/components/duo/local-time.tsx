"use client";

import { useEffect, useState } from "react";

/** "TUESDAY · 1:24 AM" in the viewer's own time, updated each minute. Empty until mounted (no SSR mismatch). */
export function LocalDayTime() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const t0 = setTimeout(tick, 0);
    const i = setInterval(tick, 30_000);
    return () => {
      clearTimeout(t0);
      clearInterval(i);
    };
  }, []);
  if (!now) return <span>&nbsp;</span>;
  const day = now.toLocaleDateString(undefined, { weekday: "long" });
  const time = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return (
    <span suppressHydrationWarning>
      {day} · {time}
    </span>
  );
}
