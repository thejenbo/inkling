import * as stylex from '@stylexjs/stylex';
import { type RefObject, useLayoutEffect, useRef, useState } from 'react';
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
  const box = useRef<HTMLSpanElement>(null);
  const smaller = useWordTooWide(box, label);
  const splotch = (
    <div {...stylex.props(styles.root, geometry.root)} aria-hidden="true" data-splotch={shape}>
      <div
        {...stylex.props(styles.art, geometry.art)}
        // Local, static SVG files from the Figma export, inlined so the fill can follow the identity color.
        dangerouslySetInnerHTML={{ __html: art ?? '' }}
      />
      <span
        ref={box}
        {...stylex.props(styles.label, empty ? styles.openSeat : size === 'medium' ? styles.nameMedium : styles.nameLarge, geometry.label)}
      >
        <span {...stylex.props(styles.lines, smaller && (size === 'medium' ? styles.smallerMedium : styles.smallerLarge))}>
          {empty ? '?' : label}
        </span>
      </span>
    </div>
  );
  return empty ? splotch : <IdentityScope color={identityColor ?? null}>{splotch}</IdentityScope>;
}

/**
 * Whether one of the name's words is wider than a line at the box's own type size: then the whole name gets smaller
 * type, so the word fits on one line instead of breaking in the middle (a word still too wide at the smaller size
 * breaks anyway). Measured against the box, which keeps the full size, so the answer doesn't flip once the name
 * shrinks. Checked again once the heading font loads, since the fallback font's widths differ.
 */
function useWordTooWide(box: RefObject<HTMLSpanElement | null>, label: string | null) {
  const [tooWide, setTooWide] = useState(false);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !label) return setTooWide(false);
    let live = true;
    const check = () => {
      const context = document.createElement('canvas').getContext('2d');
      if (!live || !context) return;
      const css = getComputedStyle(el);
      context.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      // The line's room inside the outline's padding at the full size (see styles.lines).
      const room = el.clientWidth - 2 * 3;
      setTooWide(label.split(/\s+/).some((word) => context.measureText(word).width > room));
    };
    check();
    void document.fonts?.ready.then(check);
    return () => {
      live = false;
    };
  }, [box, label]);
  return tooWide;
}

const LARGE: Record<SplotchShape, string> = { a: splotchA, b: splotchB, c: splotchC, d: splotchD };
const MEDIUM: Record<SplotchShape, string> = { a: mediumArtA, b: mediumArtB, c: mediumArtC, d: mediumArtD };
// The first seat is never open in the lobby (empty seats are always the last ones), so Figma has no open `a`.
const MEDIUM_EMPTY: Record<SplotchShape, string | null> = { a: null, b: mediumArtBEmpty, c: mediumArtCEmpty, d: mediumArtDEmpty };

/**
 * How wide a name may be, outline included: past the splotch's sides, but never into another name in the lobby.
 * Medium (the lobby): any shape can sit in any seat. Two-line names (64px tall) in the same row overlap vertically,
 * and the tightest pair is b in the first seat beside a in the second, with centers 122.5px apart. 112px leaves at
 * least 10.5px between names (about 21px on short screens, where the splotches scale to 0.9). Names in different
 * rows are far enough apart vertically. Large (setup): the same width scaled with the type (32px against 24px), so
 * a name breaks in the same places on setup as it will in the lobby.
 */
const NAME_WIDTH = { medium: '112px', large: '149.33px' } as const;

/**
 * The longest name people can enter. In a NAME_WIDTH box, with smaller type for a name with a word too wide for a
 * line, every realistic name of up to 13 characters fits on two lines. Past 13, a few don't (a short word and then a
 * long one, or three words, like "Mary Kate Park"), so they'd end in an ellipsis.
 */
export const NAME_CHARACTER_LIMIT = 13;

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
  // The name's box: centered on the splotch and NAME_WIDTH wide, so a long name can reach past the splotch's sides (but
  // never into a neighbor's name in the lobby), on at most two lines.
  label: {
    position: 'absolute',
    left: '50%',
    transform: 'translateX(-50%)',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: fontTheme.familyHeading,
    color: primitive.grayscale1000,
    textAlign: 'center',
  },
  // Up to two lines, breaking between words, or inside a word too long for a line by itself; past that, an ellipsis.
  // The clamp clips at this box, and the outline reaches half its width past the letters: the padding makes room for
  // it all around, so it isn't cut off, and the matching negative margin keeps the lines where they'd be without it.
  // On the sides there's also room for a lowercase "j", whose tail hooks 0.13em left of where the letter starts (the
  // only glyph reaching past its own box), taken from outside the line so a line's room stays the box less the
  // outline. (Letters stay inside their line, so only a third line's outline, in a name that runs past two, could
  // show in the bottom padding.)
  lines: {
    display: '-webkit-box',
    WebkitBoxOrient: 'vertical',
    WebkitLineClamp: 2,
    overflow: 'hidden',
    overflowWrap: 'break-word',
    boxSizing: 'border-box',
    maxWidth: 'calc(100% + 0.28em)',
    paddingBlock: '3px',
    paddingInline: 'calc(3px + 0.14em)',
    marginBlock: '-3px',
    marginInline: '-0.14em',
  },
  // Text on an identity color is black with a white outline, so it reads on all eight colors.
  nameLarge: {
    width: NAME_WIDTH.large,
    fontSize: font.size2xl,
    lineHeight: font.lineHeightLg,
    WebkitTextStrokeWidth: '6px',
    WebkitTextStrokeColor: primitive.grayscale000,
    paintOrder: 'stroke fill',
  },
  nameMedium: {
    width: NAME_WIDTH.medium,
    fontSize: font.sizeXl,
    lineHeight: font.lineHeightMd,
    WebkitTextStrokeWidth: '6px',
    WebkitTextStrokeColor: primitive.grayscale000,
    paintOrder: 'stroke fill',
  },
  // Smaller type for a name with a word too wide for a line at the full size (see useWordTooWide). Both are 3/4 of
  // the full size (32 to 24px, 24 to 18px: a step on setup, two in the lobby), so the setup preview breaks a name in
  // the same places as the lobby will.
  // The outline scales with the type: 6px at the full size, 4.5px at 3/4.
  smallerLarge: {
    fontSize: font.sizeXl,
    lineHeight: font.lineHeightMd,
    WebkitTextStrokeWidth: '4.5px',
    paddingBlock: '2.25px',
    paddingInline: 'calc(2.25px + 0.14em)',
    marginBlock: '-2.25px',
  },
  smallerMedium: {
    fontSize: font.sizeMd,
    lineHeight: font.lineHeightSm,
    WebkitTextStrokeWidth: '4.5px',
    paddingBlock: '2.25px',
    paddingInline: 'calc(2.25px + 0.14em)',
    marginBlock: '-2.25px',
  },
  openSeat: {
    width: NAME_WIDTH.medium,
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
