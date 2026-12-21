import * as stylex from '@stylexjs/stylex';
import { Avatar } from 'themis-ds';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { color as primitive } from 'themis-ds/tokens/primitives.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import doneBadge from '../assets/doodles/done-badge.svg';
import galleryBadge from '../assets/doodles/gallery-badge.svg';
import { IdentityScope } from './IdentityScope';

export type PlayerChipProps =
  /**
   * `done`: they've marked themselves done coloring (Figma: a ✓ badge on the chip's corner). `onGallery`: in the
   * lobby, they're still looking at the last round's pages (spec: dimmed, with a frame icon).
   */
  | { player: { name: string; color: string; done?: boolean; onGallery?: boolean } }
  /** An open seat. */
  | { player: null };

/**
 * Figma "Avatar Mutation": a player's chip in the top bar. A filled seat is a Themis outline Avatar in the player's
 * identity color, its initial outlined in white like the identity buttons' labels; an open seat is a dashed "?" square
 * (Themis avatars have no dashed style, so it's drawn here).
 */
export function PlayerChip({ player }: PlayerChipProps) {
  if (!player) {
    return (
      <span {...stylex.props(styles.open)} aria-hidden="true">
        ?
      </span>
    );
  }
  const status = player.done ? ', done' : player.onGallery ? ', still looking at the pages' : '';
  return (
    <span {...stylex.props(styles.chip)} data-testid={player.onGallery ? 'chip-on-gallery' : undefined}>
      <span {...stylex.props(styles.avatar, player.onGallery && styles.dimmed)}>
        <IdentityScope color={player.color}>
          <Avatar name={`${player.name}${status}`} initials={player.name.slice(0, 1).toUpperCase()} size="sm" variant="outline" />
        </IdentityScope>
      </span>
      {player.done && <img src={doneBadge} alt="" width={13} height={13} data-testid="chip-done" {...stylex.props(styles.badge)} />}
      {!player.done && player.onGallery && (
        <img src={galleryBadge} alt="" width={13} height={13} {...stylex.props(styles.badge)} />
      )}
    </span>
  );
}

const styles = stylex.create({
  chip: {
    position: 'relative',
    display: 'inline-flex',
    flexShrink: 0,
  },
  // The initials get the thin white outline the identity buttons' labels have (Jenny, 2026-12-21). Themis's Avatar
  // takes no text styles, but text stroke and paint order inherit, so they're set on this wrapper. The stroke is drawn
  // under the letters, so 3px shows as 1.5px outside them.
  avatar: {
    display: 'inline-flex',
    WebkitTextStrokeWidth: '3px',
    WebkitTextStrokeColor: primitive.grayscale000,
    paintOrder: 'stroke fill',
  },
  // Still on the gallery: the chip fades; the badge stays crisp so it reads.
  dimmed: { opacity: 0.5 },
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
