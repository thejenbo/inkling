import * as stylex from '@stylexjs/stylex';
import { useLayoutEffect, useRef } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { color as primitive } from 'themis-ds/tokens/primitives.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { duration, easing } from 'themis-ds/tokens/motion.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import type { Sticker } from '../party';
import { IdentityScope } from './IdentityScope';
import { PLACED, PlacedSticker, STICKER_NAMES } from './StickerArt';

export interface StickerSender {
  id: string;
  /** "you" for the viewer. */
  name: string;
  /** Their identity color, or '' for one who has none (Hue): a white sticker and name tag. */
  color: string;
  /** Landed while the reveal was open (not already there when it opened): it pops in. */
  fresh?: boolean;
}

interface StickerStackProps {
  sticker: Sticker;
  /** Who sent it, oldest first. */
  senders: readonly StickerSender[];
  /** Showing who sent it (Figma: the stack laid out flat, a name under each sticker). */
  isOpen: boolean;
  onToggle: () => void;
  /** Where the pile sits on the slide: its center, its tilt, and which edge the open row lines up with. */
  spot: StackSpot;
}

export interface StackSpot {
  x: number;
  y: number;
  deg: number;
  side: 'left' | 'right';
}

/**
 * Figma "Sticker Reactions": everyone's copy of one sticker on a page, piled up with a count, in the senders' colors.
 * Tapping the pile lays it out flat with a name under each sticker ("you" for your own), and tapping again piles it
 * back up, each sticker gliding between its two places (not with reduced motion). Stickers that land while the page is
 * showing pop in (also not with reduced motion).
 */
export function StickerStack({ sticker, senders, isOpen, onToggle, spot }: StickerStackProps) {
  const step = PLACED[sticker].width - OVERLAP[sticker];
  const names = senders.map((s) => s.name);
  const label = `${senders.length} ${STICKER_NAMES[sticker]} ${senders.length === 1 ? 'sticker' : 'stickers'}, from ${listOf(names)}`;

  // Opening or closing swaps the pile for the row, so each sticker jumps; glide it from where it was instead ("FLIP":
  // measure before and after, then animate the difference away). Positions are kept relative to the slide, so they
  // still hold after a swipe.
  const root = useRef<HTMLButtonElement>(null);
  const last = useRef<{ isOpen: boolean; places: Map<string, Point> } | null>(null);
  // A sticker pops in once, as it lands; closing rebuilds the pile, which shouldn't pop it again.
  const popped = useRef(new Set<string>());
  useLayoutEffect(() => {
    for (const s of senders) popped.current.add(s.id);
    const el = root.current;
    if (!el) return;
    const places = stickerPlaces(el);
    const before = last.current;
    last.current = { isOpen, places };
    if (!before || before.isOpen === isOpen || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    glide(el, before.places, places, isOpen ? spot.deg : -spot.deg, isOpen);
  });

  return (
    <AriaButton
      ref={root}
      aria-label={label}
      aria-expanded={isOpen}
      onPress={onToggle}
      data-testid={`stack-${sticker}`}
      {...stylex.props(styles.button, isOpen ? (spot.side === 'left' ? styles.openLeft : styles.openRight) : styles.pile)}
      style={
        isOpen
          ? spot.side === 'left'
            ? { left: OPEN_INSET, top: spot.y - 20 }
            : { right: OPEN_INSET, top: spot.y - 20 }
          : { left: spot.x, top: spot.y, transform: `translate(-50%, -50%) rotate(${spot.deg}deg)` }
      }
    >
      {isOpen ? (
        <span {...stylex.props(styles.row)}>
          {senders.map((s) => (
            <span key={s.id} {...stylex.props(styles.named)}>
              <span data-sender={s.id} {...stylex.props(styles.slot)}>
                <PlacedSticker sticker={sticker} color={s.color || color.background} />
              </span>
              <IdentityScope color={s.color}>
                <span data-name-tag {...stylex.props(styles.name)}>
                  {s.name}
                </span>
              </IdentityScope>
            </span>
          ))}
        </span>
      ) : (
        <span {...stylex.props(styles.pileInner)}>
          <span {...stylex.props(styles.stickers)}>
            {senders.map((s, i) => (
              <span
                key={s.id}
                data-sender={s.id}
                {...stylex.props(styles.slot, s.fresh && !popped.current.has(s.id) && styles.pop)}
                style={{ marginRight: i === senders.length - 1 ? 0 : -(PLACED[sticker].width - step) }}
              >
                <PlacedSticker sticker={sticker} color={s.color || color.background} />
              </span>
            ))}
          </span>
          <span data-count {...stylex.props(styles.count)} aria-hidden="true">
            {senders.length}
          </span>
        </span>
      )}
    </AriaButton>
  );
}

/** How far each sticker in a pile tucks under the next, from Figma (heart: 44px wide, 9px apart). */
const OVERLAP: Record<Sticker, number> = { heart: 35, party: 33, star: 33, skull: 25 };
/** An open row lines up with the slide's edge, 24px in, so it never runs off the screen. */
const OPEN_INSET = 24;

interface Point {
  x: number;
  y: number;
}

/** Each sticker's center, by sender, relative to the slide the stack sits on. */
function stickerPlaces(el: HTMLElement): Map<string, Point> {
  const origin = (el.offsetParent ?? document.body).getBoundingClientRect();
  const places = new Map<string, Point>();
  for (const node of el.querySelectorAll<HTMLElement>('[data-sender]')) {
    const r = node.getBoundingClientRect();
    places.set(node.dataset.sender!, { x: r.left + r.width / 2 - origin.left, y: r.top + r.height / 2 - origin.top });
  }
  return places;
}

/** A Themis motion token's value, read from the page (the tokens are CSS variables). */
function token(variable: string, fallback: string): string {
  const name = variable.match(/var\((--[^),]+)/)?.[1];
  return (name && getComputedStyle(document.documentElement).getPropertyValue(name).trim()) || fallback;
}

/**
 * Moves each sticker from where it was to where it is now. `tilt` is how far it was turned from its new angle: the
 * pile's tilt when opening (the row is upright), and the opposite when closing (inside the turned pile, an upright
 * sticker is turned back by the pile's tilt). When closing, the stickers sit inside the turned pile, so the distance
 * is turned back the same way.
 */
function glide(el: HTMLElement, from: Map<string, Point>, to: Map<string, Point>, tilt: number, opening: boolean) {
  // The page may give it back in seconds ("0.2s") or milliseconds.
  const slow = token(duration.slow, '200ms');
  const ms = parseFloat(slow) * (/\d\s*s$/.test(slow) ? 1000 : 1);
  const curve = token(easing.standard, 'ease-out');
  const turn = (-tilt * Math.PI) / 180;
  let i = 0;
  for (const node of el.querySelectorAll<HTMLElement>('[data-sender]')) {
    const a = from.get(node.dataset.sender!);
    const b = to.get(node.dataset.sender!);
    if (!a || !b) continue;
    let dx = a.x - b.x;
    let dy = a.y - b.y;
    if (!opening) [dx, dy] = [dx * Math.cos(turn) - dy * Math.sin(turn), dx * Math.sin(turn) + dy * Math.cos(turn)];
    node.animate([{ transform: `translate(${dx}px, ${dy}px) rotate(${tilt}deg)` }, { transform: 'none' }], {
      duration: ms * 1.5,
      delay: i++ * 30,
      easing: curve,
      fill: 'backwards',
    });
  }
  // The names (opening) or the count (closing) fade in once the stickers are nearly there.
  for (const node of el.querySelectorAll<HTMLElement>(opening ? '[data-name-tag]' : '[data-count]')) {
    node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, delay: ms, easing: curve, fill: 'backwards' });
  }
}

function listOf(names: readonly string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

const pop = stylex.keyframes({
  '0%': { transform: 'scale(0.4)', opacity: 0 },
  '60%': { transform: 'scale(1.15)', opacity: 1 },
  '100%': { transform: 'scale(1)', opacity: 1 },
});

const styles = stylex.create({
  button: {
    position: 'absolute',
    zIndex: 1,
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    outline: 'none',
    borderRadius: radius.radiusMd,
    ':focus-visible': {
      outlineStyle: 'solid',
      outlineWidth: borderWidth.widthFocusRing,
      outlineColor: color.border,
      outlineOffset: '2px',
    },
  },
  pile: {},
  openLeft: { zIndex: 2 },
  openRight: { zIndex: 2 },
  pileInner: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
  },
  stickers: {
    display: 'flex',
    alignItems: 'center',
    // The count tucks 8px under the stickers.
    marginBottom: '-8px',
  },
  slot: { display: 'block' },
  pop: {
    animationName: {
      default: pop,
      '@media (prefers-reduced-motion: reduce)': 'none',
    },
    animationDuration: '320ms',
    animationTimingFunction: 'ease-out',
  },
  count: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '16px',
    height: '16px',
    boxSizing: 'border-box',
    borderWidth: borderWidth.widthXs,
    borderStyle: 'solid',
    borderColor: color.border,
    borderRadius: radius.radiusFull,
    backgroundColor: color.background,
    color: color.text,
    fontFamily: fontTheme.familyHeading,
    fontWeight: font.weightSemibold,
    fontSize: font.sizeXs,
    lineHeight: font.lineHeightXs,
  },
  row: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: spacing['3xs'],
  },
  named: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: spacing['3xs'],
  },
  name: {
    display: 'block',
    paddingInline: spacing['3xs'],
    borderWidth: borderWidth.widthXs,
    borderStyle: 'solid',
    borderColor: color.border,
    borderRadius: radius.radiusFull,
    backgroundColor: color.background,
    color: color.text,
    fontFamily: fontTheme.familyHeading,
    fontWeight: font.weightSemibold,
    fontSize: font.sizeXs,
    lineHeight: font.lineHeightXs,
    whiteSpace: 'nowrap',
    // Black letters with a thin white outline, like the avatars' initials, on every tag (Hue's white one too, so they
    // all render alike). The stroke is drawn under the letters, so 3px shows as 1.5px outside them.
    WebkitTextStrokeWidth: '3px',
    WebkitTextStrokeColor: primitive.grayscale000,
    paintOrder: 'stroke fill',
  },
});
