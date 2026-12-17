import { useEffect, useRef } from 'react';

import { ButtonPicture } from '../components/ButtonPicture';
import { activeParticipants, isMinuteOffered, type PartyConnection, type PlayerId, RULES } from '../party';
import { usePartyEvents, usePartyState } from '../party/react';
import type { ToastLine } from '../toastLine';
import { formatClock } from './useCountdown';

/**
 * Turns what happens in the round into toasts (spec: What players see; Figma: the coloring page frames). Toasts go
 * through `line`, which shows one at a time with button toasts first.
 *
 * Returns whether the +1:00 offer is up, so the tour can end when it comes (spec: First-time tour).
 */
export function useRoundToasts({
  connection,
  line,
  doneIsPending,
}: {
  connection: PartyConnection;
  line: ToastLine;
  /** "i'm done" was tapped and is waiting out its grace period: no +1:00 offer meanwhile. */
  doneIsPending: boolean;
}): { minuteOffered: boolean } {
  const state = usePartyState(connection);
  const me = connection.me;
  const round = state.phase.kind === 'coloring' ? state.phase.round : null;
  const nameOf = (id: PlayerId) => connection.getState().players[id]?.name ?? 'Someone';

  // Hue picked the page: the first toast of the round, for everyone (spec: Picking a page).
  const hueToastFor = useRef<number | null>(null);
  useEffect(() => {
    if (!round || round.pickedBy !== 'hue' || hueToastFor.current === round.number) return;
    hueToastFor.current = round.number;
    line.push('hue-pick', 'info', {
      tone: 'brand',
      description:
        round.hueReason === 'picker-left'
          ? 'The picker left, so this page was automatically selected. Hope you like it!'
          : 'Time ran out, so this page was automatically selected. Hope you like it!',
    });
  }, [round, line]);

  usePartyEvents(connection, (e) => {
    const s = connection.getState();
    if (s.phase.kind !== 'coloring') return;
    const r = s.phase.round;
    switch (e.type) {
      case 'wrapUpStarted': {
        if (e.reason.kind === 'half-done') {
          const active = activeParticipants(r);
          const done = active.filter((p) => p.done).length;
          line.push('wrap-up', 'info', {
            description: `${done}/${active.length} of your party is done coloring. Wrapping up in ${formatClock(RULES.wrapUpMs / 1000)}!`,
          });
        } else {
          // One toast for both: who went, and that it started the wrap-up.
          const { playerId, kind } = e.reason;
          line.remove(`away-${playerId}`);
          line.push('wrap-up', 'info', {
            description: `${nameOf(playerId)} ${kind === 'left' ? 'has disconnected' : 'stepped away'}. Wrapping up!`,
          });
        }
        break;
      }
      case 'playerLeft':
        if (e.playerId !== me && e.playerId in r.participants) {
          line.push(`away-${e.playerId}`, 'info', { description: `${nameOf(e.playerId)} has disconnected.` });
        }
        break;
      case 'playerIdle':
        if (e.inRound && e.playerId !== me) {
          line.push(`away-${e.playerId}`, 'info', { description: `${nameOf(e.playerId)} stepped away.` });
        }
        break;
      case 'playerBack':
        if (e.playerId !== me && e.playerId in r.participants) {
          line.push(`back-${e.playerId}`, 'info', { description: `${nameOf(e.playerId)} is back!` });
        }
        break;
      case 'playerJoined':
        if (e.playerId === me) break;
        line.push(`joined-${e.playerId}`, 'info', {
          description:
            e.playerId in r.participants
              ? `${nameOf(e.playerId)} is back!`
              : `${nameOf(e.playerId)} has joined and is waiting for the next round!`,
        });
        break;
      case 'minuteAdded':
        line.remove('minute-offer');
        line.push('minute-added', 'info', {
          // Not attributed: done players only hear that someone wanted more time (spec: The +1:00 extension).
          description: r.participants[me]?.done ? 'Someone needs more time! 60s added.' : '60s added to the timer!',
        });
        break;
      case 'nobodyDoneReminder':
        line.push('reminder', 'info', {
          description: (
            <>
              Tap <ButtonPicture done={false} /> when your page is finished.
            </>
          ),
        });
        break;
    }
  });

  // The +1:00 offer, from 0:30 until it's used, time runs out or the player marks done. Shown when it starts; a player
  // who closes it isn't asked again unless it comes back (after taking back "done").
  const minuteOffered = !!round && !doneIsPending && isMinuteOffered(round, me, connection.serverNow());
  const wasOffered = useRef(false);
  useEffect(() => {
    if (minuteOffered && !wasOffered.current) {
      line.push('minute-offer', 'button', {
        description: 'Need some more time?',
        action: { label: 'Add 60s', onAction: () => void connection.send({ type: 'addMinute' }) },
        timeout: null,
      });
    } else if (!minuteOffered && wasOffered.current) {
      line.remove('minute-offer');
    }
    wasOffered.current = minuteOffered;
  }, [minuteOffered, line, connection]);

  return { minuteOffered };
}
