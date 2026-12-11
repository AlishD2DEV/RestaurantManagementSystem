import { useEffect, useState } from "react";

/**
 * Live "how long has this been going" timer for a timestamp.
 * Re-renders every `intervalMs` so table cards show a fresh elapsed time
 * without re-fetching anything. The clock itself only runs inside the
 * effect (render stays pure); the first tick lands right after mount.
 */
export const useElapsed = (since?: string | null, intervalMs = 15000) => {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (!since) return;
    const update = () => setNow(Date.now());
    const id = window.setInterval(update, intervalMs);
    const first = window.setTimeout(update, 0);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(first);
    };
  }, [since, intervalMs]);

  if (!since || now === null) return null;
  const ms = now - new Date(since).getTime();
  if (ms < 0) return "0m";

  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  return `${minutes}m`;
};

/** 14:05 style clock time for order timestamps. */
export const formatClock = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
