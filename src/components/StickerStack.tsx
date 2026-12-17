import * as stylex from '@stylexjs/stylex';
import { Button as AriaButton } from 'react-aria-components';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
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
 * back up. Stickers that land while the page is showing pop in (not with reduced motion).
 */
export function StickerStack({ sticker, senders, isOpen, onToggle, spot }: StickerStackProps) {
  const step = PLACED[sticker].width - OVERLAP[sticker];
  const names = senders.map((s) => s.name);
  const label = `${senders.length} ${STICKER_NAMES[sticker]} ${senders.length === 1 ? 'sticker' : 'stickers'}, from ${listOf(names)}`;

  return (
    <AriaButton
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
              <PlacedSticker sticker={sticker} color={s.color} />
              <IdentityScope color={s.color}>
                <span {...stylex.props(styles.name)}>{s.name}</span>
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
                {...stylex.props(styles.slot, s.fresh && styles.pop)}
                style={{ marginRight: i === senders.length - 1 ? 0 : -(PLACED[sticker].width - step) }}
              >
                <PlacedSticker sticker={sticker} color={s.color} />
              </span>
            ))}
          </span>
          <span {...stylex.props(styles.count)} aria-hidden="true">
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
  },
});
