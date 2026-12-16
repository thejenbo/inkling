import * as stylex from '@stylexjs/stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { color as primitive } from 'themis-ds/tokens/primitives.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import splotchA from '../assets/splotches/a.svg?raw';
import splotchB from '../assets/splotches/b.svg?raw';
import splotchC from '../assets/splotches/c.svg?raw';
import splotchD from '../assets/splotches/d.svg?raw';
import { IdentityScope } from './IdentityScope';

export type SplotchShape = 'a' | 'b' | 'c' | 'd';

/** Each seat has its own splotch shape, as in the lobby frame: the creator's is `a`, then `b`, `c`, `d`. */
export function splotchForSeat(seat: number): SplotchShape {
  return (['a', 'b', 'c', 'd'] as const)[seat % 4]!;
}

interface NameSplotchProps {
  shape: SplotchShape;
  /** The name to show, or the placeholder while the player hasn't typed one. */
  label: string;
  identityColor: string;
}

/**
 * Figma "Name Splotch" (large, active): a paint splotch in the player's color with their name over it. The splotch's
 * fill uses `currentColor`, set from the identity scope's background, so any of the eight colors works with one
 * drawing per shape. Decorative: the name is also in the text field, so the splotch is hidden from screen readers.
 */
export function NameSplotch({ shape, label, identityColor }: NameSplotchProps) {
  const art = SHAPES[shape];
  return (
    <IdentityScope color={identityColor}>
      <div {...stylex.props(styles.root, shapeStyles[shape].root)} aria-hidden="true">
        <div
          {...stylex.props(styles.art, shapeStyles[shape].art)}
          // Local, static SVG files from the Figma export, inlined so the fill can follow the identity color.
          dangerouslySetInnerHTML={{ __html: art }}
        />
        <span {...stylex.props(styles.label, shapeStyles[shape].label)}>{label}</span>
      </div>
    </IdentityScope>
  );
}

const SHAPES: Record<SplotchShape, string> = { a: splotchA, b: splotchB, c: splotchC, d: splotchD };

const styles = stylex.create({
  root: {
    position: 'relative',
    flexShrink: 0,
    height: '150px',
  },
  art: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    color: color.background,
    lineHeight: 0,
  },
  label: {
    position: 'absolute',
    left: 0,
    right: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    fontFamily: fontTheme.familyHeading,
    fontSize: font.size2xl,
    lineHeight: font.lineHeightLg,
    color: primitive.grayscale1000,
    whiteSpace: 'nowrap',
    textOverflow: 'ellipsis',
    // Text on an identity color is black with a white outline, so it reads on all eight colors.
    WebkitTextStrokeWidth: '6px',
    WebkitTextStrokeColor: primitive.grayscale000,
    paintOrder: 'stroke fill',
  },
});

// Sizes and offsets from the four large, active Figma variants.
const shapeA = stylex.create({
  root: { width: '198.913px' },
  art: { width: '122.229px', height: '138px', transform: 'translate(calc(-50% - 7.34px), -50%)' },
  label: { top: '18.84%', bottom: '17.39%' },
});
const shapeB = stylex.create({
  root: { width: '192.713px' },
  art: { width: '132.947px', height: '148.164px', transform: 'translate(calc(-50% + 0.13px), calc(-50% - 0.92px))' },
  label: { top: '26.85%', bottom: '14.09%' },
});
const shapeC = stylex.create({
  root: { width: '192.713px' },
  art: { width: '132.038px', height: '140px', transform: 'translate(-50%, -50%)' },
  label: { top: '17.14%', bottom: '20%' },
});
const shapeD = stylex.create({
  root: { width: '205.714px' },
  // The Figma layer is flipped horizontally.
  art: { width: '131.453px', height: '138.923px', transform: 'translate(calc(-50% + 7.14px), calc(-50% + 0.42px)) scaleX(-1)' },
  label: { top: '13.76%', bottom: '18.54%' },
});
const shapeStyles = { a: shapeA, b: shapeB, c: shapeC, d: shapeD };
