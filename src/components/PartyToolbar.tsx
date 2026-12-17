import * as stylex from '@stylexjs/stylex';
import { type ReactNode, useState } from 'react';
import { spacing } from 'themis-ds/tokens/spacing.stylex';

import { RULES } from '../party';
import { ExitButton } from './ExitButton';
import { LeavePartyModal } from './LeavePartyModal';
import { PlayerChip } from './PlayerChip';

interface PartyToolbarProps {
  /** Seated players in seat order; open seats are filled in up to the party size. */
  players: readonly { id: string; name: string; color: string; done?: boolean; onGallery?: boolean }[];
  onExit?: () => void;
  /** Ask before exiting: once you're in the party, leaving gives up your place in the next round. */
  confirmExit?: boolean;
  /** The top-right slot: the timer while a countdown runs. Empty otherwise, but it keeps its space. */
  timer?: ReactNode;
  /** Between the legend and the timer: "i'm done" while coloring. */
  action?: ReactNode;
}

/** Figma "Party Toolbar": exit, the player legend, and the timer slot. */
export function PartyToolbar({ players, onExit, confirmExit = false, timer, action }: PartyToolbarProps) {
  const openSeats = Math.max(0, RULES.maxPlayers - players.length);
  const [confirming, setConfirming] = useState(false);
  return (
    <div {...stylex.props(styles.toolbar)}>
      <ExitButton onPress={confirmExit ? () => setConfirming(true) : onExit} />
      {confirmExit && <LeavePartyModal isOpen={confirming} onOpenChange={setConfirming} onLeave={() => onExit?.()} />}
      <div {...stylex.props(styles.legend)} role="group" aria-label="Your coloring crew">
        {players.map((p) => (
          <PlayerChip key={p.id} player={p} />
        ))}
        {Array.from({ length: openSeats }, (_, i) => (
          <PlayerChip key={`open-${i}`} player={null} />
        ))}
        {openSeats > 0 && <span {...stylex.props(styles.visuallyHidden)}>{`${openSeats} open ${openSeats === 1 ? 'seat' : 'seats'}`}</span>}
      </div>
      {action}
      <div {...stylex.props(styles.timerSlot)}>{timer}</div>
    </div>
  );
}

const styles = stylex.create({
  toolbar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  legend: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing.xs,
  },
  timerSlot: {
    width: '40px',
    height: '40px',
    flexShrink: 0,
  },
  visuallyHidden: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  },
});
