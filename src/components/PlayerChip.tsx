import * as stylex from '@stylexjs/stylex';
import { Avatar } from 'themis-ds';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import doneBadge from '../assets/doodles/done-badge.svg';
import { IdentityScope } from './IdentityScope';

export type PlayerChipProps =
  /** `done`: they've marked themselves done coloring (Figma: a ✓ badge on the chip's corner). */
  | { player: { name: string; color: string; done?: boolean } }
  /** An open seat. */
  | { player: null };

/**
 * Figma "Avatar Mutation": a player's chip in the top bar. A filled seat is a Themis outline Avatar in the player's
 * identity color; an open seat is a dashed "?" square (Themis avatars have no dashed style, so it's drawn here).
 */
export function PlayerChip({ player }: PlayerChipProps) {
  if (!player) {
    return (
      <span {...stylex.props(styles.open)} aria-hidden="true">
        ?
      </span>
    );
  }
  return (
    <span {...stylex.props(styles.chip)}>
      <IdentityScope color={player.color}>
        <Avatar
          name={player.done ? `${player.name}, done` : player.name}
          initials={player.name.slice(0, 1).toUpperCase()}
          size="sm"
          variant="outline"
        />
      </IdentityScope>
      {player.done && <img src={doneBadge} alt="" width={13} height={13} data-testid="chip-done" {...stylex.props(styles.badge)} />}
    </span>
  );
}

const styles = stylex.create({
  chip: {
    position: 'relative',
    display: 'inline-flex',
    flexShrink: 0,
  },
  badge: {
    position: 'absolute',
    right: '-4px',
    bottom: '-4px',
    pointerEvents: 'none',
  },
  open: {
    boxSizing: 'border-box',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    flexShrink: 0,
    borderRadius: radius.radiusMd,
    borderStyle: 'dashed',
    borderWidth: borderWidth.widthMandatory,
    borderColor: color.border,
    backgroundColor: color.background,
    color: color.text,
    fontFamily: fontTheme.familyHeading,
    fontSize: font.sizeXs,
    fontWeight: font.weightBold,
    userSelect: 'none',
  },
});
