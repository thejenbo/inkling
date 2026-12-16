import * as stylex from '@stylexjs/stylex';
import { Avatar } from 'themis-ds';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import { IdentityScope } from './IdentityScope';

export type PlayerChipProps =
  | { player: { name: string; color: string } }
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
    <IdentityScope color={player.color}>
      <Avatar name={player.name} initials={player.name.slice(0, 1).toUpperCase()} size="sm" variant="outline" />
    </IdentityScope>
  );
}

const styles = stylex.create({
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
