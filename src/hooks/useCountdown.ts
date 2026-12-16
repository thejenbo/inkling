import { useEffect, useState } from 'react';

import type { PartyConnection } from '../party';

/**
 * Milliseconds left until `endsAt` on the server's clock, refreshed a few times a second. Null when there's no
 * deadline. Countdowns always use the server's clock (handoff: Build notes), so every phone shows the same time.
 */
export function useCountdown(connection: PartyConnection, endsAt: number | null): number | null {
  const [now, setNow] = useState(() => connection.serverNow());
  useEffect(() => {
    if (endsAt === null) return;
    setNow(connection.serverNow());
    const id = setInterval(() => setNow(connection.serverNow()), 250);
    return () => clearInterval(id);
  }, [connection, endsAt]);
  return endsAt === null ? null : Math.max(0, endsAt - now);
}

/** Whole seconds left, rounded up, so "0:10" shows for the full first second and "0:00" only at the end. */
export function secondsLeft(ms: number): number {
  return Math.ceil(ms / 1000);
}

/** `m:ss`, as on the Figma timer ("0:09"). */
export function formatClock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
