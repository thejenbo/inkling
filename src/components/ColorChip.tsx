import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { color as primitive } from 'themis-ds/tokens/primitives.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

interface ColorChipProps {
  /** The fill: an identity color, or null for white (Hue's, who has none). */
  color: string | null;
  children: ReactNode;
  /** Hide it from screen readers when what it says is already read out elsewhere (e.g. the chosen swatch). */
  'aria-hidden'?: boolean;
  /** Layout-only StyleX overrides (margin, flex, grid placement). */
  xstyle?: stylex.StyleXStyles;
}

/**
 * Figma "ChipMutation": a small read-only label pill, a Themis Chip in a color of the player's (or white) with the
 * heading font. The name tags under reaction stickers, the tour's "Try it", and the chosen favorite color's name.
 *
 * Its own span rather than a wrapped Themis Chip: Chip takes only its tones, and this fill is a runtime color.
 */
export function ColorChip({ color: fill, children, 'aria-hidden': ariaHidden, xstyle }: ColorChipProps) {
  return (
    <span aria-hidden={ariaHidden} {...stylex.props(styles.chip, fill !== null && styles.fill(fill), xstyle)}>
      {children}
    </span>
  );
}

const styles = stylex.create({
  // Figma: 20px tall, 6px × 2px padding inside a 1px border (4px on the chip, 2px more around its text; Figma's stroke
  // is inside, so it comes off the padding).
  chip: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    boxSizing: 'border-box',
    height: '20px',
    paddingInline: `calc(${spacing['2xs']} + ${spacing['3xs']} - ${borderWidth.widthXs})`,
    paddingBlock: `calc(${spacing['3xs']} - ${borderWidth.widthXs})`,
    borderStyle: 'solid',
    borderWidth: borderWidth.widthXs,
    borderColor: color.borderBrand,
    borderRadius: radius.radiusFull,
    backgroundColor: color.background,
    color: primitive.grayscale1000,
    fontFamily: fontTheme.familyHeading,
    fontWeight: font.weightSemibold,
    fontSize: font.sizeXs,
    lineHeight: font.lineHeightXs,
    whiteSpace: 'nowrap',
    // Black letters with a thin white outline, like the avatars' initials, on every chip (white ones too, so they all
    // render alike) (Jenny, 2026-12-30). The stroke is drawn under the letters, so 3px shows as 1.5px outside them.
    WebkitTextStrokeWidth: '3px',
    WebkitTextStrokeColor: primitive.grayscale000,
    paintOrder: 'stroke fill',
  },
  fill: (c: string) => ({ backgroundColor: c }),
});
