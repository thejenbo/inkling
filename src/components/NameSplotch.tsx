import * as stylex from '@stylexjs/stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { color as primitive } from 'themis-ds/tokens/primitives.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import splotchA from '../assets/splotches/a.svg?raw';
import splotchB from '../assets/splotches/b.svg?raw';
import splotchC from '../assets/splotches/c.svg?raw';
import splotchD from '../assets/splotches/d.svg?raw';
import mediumArtA from '../assets/splotches/medium-a.svg?raw';
import mediumArtBEmpty from '../assets/splotches/medium-b-empty.svg?raw';
import mediumArtB from '../assets/splotches/medium-b.svg?raw';
import mediumArtCEmpty from '../assets/splotches/medium-c-empty.svg?raw';
import mediumArtC from '../assets/splotches/medium-c.svg?raw';
import mediumArtDEmpty from '../assets/splotches/medium-d-empty.svg?raw';
import mediumArtD from '../assets/splotches/medium-d.svg?raw';
import { SPLOTCHES, type Splotch } from '../party';
import { IdentityScope } from './IdentityScope';

/** Each player's own shape (the party gives it out: see `SPLOTCHES` in src/party/rules.ts). */
export type SplotchShape = Splotch;

/**
 * Shapes for the lobby's open places, drawn as "?" outlines: ones with an outline drawing that no seated player has,
 * so no shape shows twice. If there aren't enough, the rest repeat.
 */
export function openSplotches(taken: readonly SplotchShape[], count: number): SplotchShape[] {
  const outlined = SPLOTCHES.filter((x) => MEDIUM_EMPTY[x] !== null);
  const free = outlined.filter((x) => !taken.includes(x));
  const pool = free.length > 0 ? free : outlined;
  return Array.from({ length: count }, (_, i) => pool[i % pool.length]!);
}

interface NameSplotchProps {
  shape: SplotchShape;
  /**
   * `large`: the setup card's own splotch. `medium`: one of the four in the lobby crew. Each has its own drawings
   * and offsets from Figma.
   * @default 'large'
   */
  size?: 'large' | 'medium';
  /**
   * The name to show, or the placeholder while the player hasn't typed one. Null for an open seat (medium only): an
   * empty outline with a question mark.
   */
  label: string | null;
  /** The player's identity color. Ignored for an open seat. */
  identityColor?: string;
}

/**
 * Figma "Name Splotch": a paint splotch in the player's color with their name over it. The splotch's fill uses
 * `currentColor`, set from the identity scope's background, so any of the eight colors works with one drawing per
 * shape. Decorative: the names are also announced elsewhere (the text field, the crew legend), so the splotch is hidden
 * from screen readers.
 */
export function NameSplotch({ shape, size = 'large', label, identityColor }: NameSplotchProps) {
  const empty = label === null;
  const art = size === 'large' ? LARGE[shape] : empty ? MEDIUM_EMPTY[shape] : MEDIUM[shape];
  const geometry = size === 'large' ? largeStyles[shape] : empty ? mediumEmptyStyles[shape] : mediumStyles[shape];
  const splotch = (
    <div {...stylex.props(styles.root, geometry.root)} aria-hidden="true" data-splotch={shape}>
      <div
        {...stylex.props(styles.art, geometry.art)}
        // Local, static SVG files from the Figma export, inlined so the fill can follow the identity color.
        dangerouslySetInnerHTML={{ __html: art ?? '' }}
      />
      <span {...stylex.props(styles.label, empty ? styles.openSeat : size === 'medium' ? styles.nameMedium : styles.nameLarge, geometry.label)}>
        {empty ? '?' : label}
      </span>
    </div>
  );
  return empty ? splotch : <IdentityScope color={identityColor ?? null}>{splotch}</IdentityScope>;
}

const LARGE: Record<SplotchShape, string> = { a: splotchA, b: splotchB, c: splotchC, d: splotchD };
const MEDIUM: Record<SplotchShape, string> = { a: mediumArtA, b: mediumArtB, c: mediumArtC, d: mediumArtD };
// The first seat is never open in the lobby (empty seats are always the last ones), so Figma has no open `a`.
const MEDIUM_EMPTY: Record<SplotchShape, string | null> = { a: null, b: mediumArtBEmpty, c: mediumArtCEmpty, d: mediumArtDEmpty };

const styles = stylex.create({
  root: {
    position: 'relative',
    flexShrink: 0,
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
    color: primitive.grayscale1000,
    whiteSpace: 'nowrap',
    textOverflow: 'ellipsis',
  },
  // Text on an identity color is black with a white outline, so it reads on all eight colors.
  nameLarge: {
    fontSize: font.size2xl,
    lineHeight: font.lineHeightLg,
    WebkitTextStrokeWidth: '6px',
    WebkitTextStrokeColor: primitive.grayscale000,
    paintOrder: 'stroke fill',
  },
  nameMedium: {
    fontSize: font.sizeXl,
    lineHeight: font.lineHeightMd,
    WebkitTextStrokeWidth: '6px',
    WebkitTextStrokeColor: primitive.grayscale000,
    paintOrder: 'stroke fill',
  },
  openSeat: {
    fontSize: font.size2xl,
    lineHeight: font.lineHeightLg,
  },
});

// Sizes and offsets from the four large, active Figma variants.
const shapeA = stylex.create({
  root: { width: '198.913px', height: '150px' },
  art: { width: '122.229px', height: '138px', transform: 'translate(calc(-50% - 7.34px), -50%)' },
  label: { top: '18.84%', bottom: '17.39%' },
});
const shapeB = stylex.create({
  root: { width: '192.713px', height: '150px' },
  art: { width: '132.947px', height: '148.164px', transform: 'translate(calc(-50% + 0.13px), calc(-50% - 0.92px))' },
  label: { top: '26.85%', bottom: '14.09%' },
});
const shapeC = stylex.create({
  root: { width: '192.713px', height: '150px' },
  art: { width: '132.038px', height: '140px', transform: 'translate(-50%, -50%)' },
  label: { top: '17.14%', bottom: '20%' },
});
const shapeD = stylex.create({
  root: { width: '205.714px', height: '150px' },
  // The Figma layer is flipped horizontally.
  art: { width: '131.453px', height: '138.923px', transform: 'translate(calc(-50% + 7.14px), calc(-50% + 0.42px)) scaleX(-1)' },
  label: { top: '13.76%', bottom: '18.54%' },
});
const largeStyles = { a: shapeA, b: shapeB, c: shapeC, d: shapeD };

// The lobby's four splotches (Figma "Party Card - Lobby"), active and open. Offsets are from each frame's center.
const mediumA = stylex.create({
  root: { width: '159px', height: '111px' },
  art: { width: '98.571px', height: '110.4px', transform: 'translate(calc(-50% - 5.21px), calc(-50% - 0.3px))' },
  label: { top: '18.02%', bottom: '18.56%' },
});
const mediumB = stylex.create({
  root: { width: '168px', height: '122px' },
  art: { width: '106.9px', height: '120.249px', transform: 'translate(calc(-50% - 0.06px), calc(-50% + 0.07px))' },
  label: { top: '27.69%', bottom: '13.77%' },
});
const mediumC = stylex.create({
  root: { width: '166px', height: '113px' },
  art: { width: '104.654px', height: '111.508px', transform: 'translate(calc(-50% - 0.3px), calc(-50% - 0.05px))' },
  label: { top: '17.54%', bottom: '20.44%' },
});
const mediumD = stylex.create({
  root: { width: '166px', height: '112px' },
  // The Figma layer is flipped horizontally.
  art: { width: '105.162px', height: '111.138px', transform: 'translate(calc(-50% + 6.8px), calc(-50% + 0.34px)) scaleX(-1)' },
  label: { top: '13.76%', bottom: '18.54%' },
});
const mediumStyles = { a: mediumA, b: mediumB, c: mediumC, d: mediumD };

const mediumBOpen = stylex.create({
  root: { width: '166px', height: '119px' },
  art: { width: '104.762px', height: '118.102px', transform: 'translate(-50%, calc(-50% - 0.43px))' },
  label: { top: '28.82%', bottom: '12.24%' },
});
const mediumCOpen = stylex.create({
  root: { width: '166px', height: '113px' },
  art: { width: '104.654px', height: '111.508px', transform: 'translate(calc(-50% - 0.3px), calc(-50% + 0.06px))' },
  label: { top: '19.75%', bottom: '18.23%' },
});
const mediumDOpen = stylex.create({
  root: { width: '166px', height: '112px' },
  art: { width: '105.162px', height: '111.138px', transform: 'translate(calc(-50% + 4.8px), calc(-50% + 0.34px)) scaleX(-1)' },
  label: { top: '13.76%', bottom: '18.54%' },
});
// `a` never shows open (see MEDIUM_EMPTY); it borrows the active geometry so the table is complete.
const mediumEmptyStyles = { a: mediumA, b: mediumBOpen, c: mediumCOpen, d: mediumDOpen };
