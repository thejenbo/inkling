import { useEffect, useRef } from 'react';

import type { PartyConnection } from '../party';
import { usePartyEvents } from '../party/react';
import type { ToastLine } from '../toastLine';

/** How long a done player sits without touching the page before the reminder (spec: about 20 to 30 seconds). */
export const KEEP_COLORING_IDLE_MS = 25_000;
/** With less than this left on the wrap-up countdown, there's no time to color more, so no reminder. */
export const KEEP_COLORING_MIN_LEFT_MS = 30_000;

// Once per party, on this phone (the coloring screen comes and goes each round; the connection lasts the party).
const remindedParties = new WeakSet<PartyConnection>();

/**
 * The one-time "keep coloring" reminder (spec: Reminding done players). Once a player is committed as done (after the
 * grace period) and hasn't touched the page for about 25 seconds, a toast tells them they still can. Skipped if they've
 * colored since marking done, if the wrap-up countdown is nearly over, or if it's already been shown this party. The
 * wrap-up countdown toast wins: the reminder waits while it's showing, and it's taken away if the countdown starts.
 * Any tap on the page dismisses it.
 *
 * Returns callbacks for the page: `onTouch` for any touch on it (taps, drags, pinches), `onFill` when a shape fills.
 */
export function useKeepColoringReminder({
  connection,
  line,
  committedDone,
  msLeft,
}: {
  connection: PartyConnection;
  line: ToastLine;
  /** Done, sent to the party (not still in the grace period). */
  committedDone: boolean;
  /** Time left on the wrap-up countdown, or null before it starts. */
  msLeft: number | null;
}): { onTouch: () => void; onFill: () => void } {
  const lastTouch = useRef(0);
  const coloredSinceDone = useRef(false);
  const latest = useRef({ msLeft, committedDone });
  latest.current = { msLeft, committedDone };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = () => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  };

  const due = () => Math.max(0, lastTouch.current + KEEP_COLORING_IDLE_MS - Date.now());

  const remind = () => {
    timer.current = null;
    const { msLeft: left, committedDone: done } = latest.current;
    if (!done || coloredSinceDone.current || remindedParties.has(connection)) return;
    if (left !== null && left < KEEP_COLORING_MIN_LEFT_MS) return;
    // Touched since this was set: wait out the rest of the quiet time.
    if (due() > 0) return void (timer.current = setTimeout(remind, due()));
    // The wrap-up countdown toast wins: try again once it's gone.
    if (line.has('wrap-up')) return void (timer.current = setTimeout(remind, 2_000));
    remindedParties.add(connection);
    line.push('keep-coloring', 'info', { description: 'There’s still time! Keep coloring until the round ends.' });
  };

  // Committed as done: start the quiet time. Taking it back cancels everything.
  useEffect(() => {
    if (!committedDone) {
      stop();
      line.remove('keep-coloring');
      return;
    }
    coloredSinceDone.current = false;
    lastTouch.current = Date.now();
    timer.current = setTimeout(remind, KEEP_COLORING_IDLE_MS);
    return stop;
    // remind reads the latest values through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [committedDone, line, connection]);

  // The wrap-up countdown starting takes the reminder away (it waits while the countdown toast shows).
  usePartyEvents(connection, (e) => {
    if (e.type === 'wrapUpStarted') line.remove('keep-coloring');
  });

  return {
    onTouch: () => {
      lastTouch.current = Date.now();
      line.remove('keep-coloring');
    },
    onFill: () => {
      if (latest.current.committedDone) {
        coloredSinceDone.current = true;
        stop();
      }
    },
  };
}
