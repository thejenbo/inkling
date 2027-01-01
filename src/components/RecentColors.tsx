import * as stylex from '@stylexjs/stylex';
import { type Ref, useEffect, useRef, useState } from 'react';
import { Button } from 'react-aria-components';
import { ColorPickerSwatch, ColorSwatch } from 'themis-ds';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { duration, easing } from 'themis-ds/tokens/motion.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';

interface RecentColorsProps {
  /** The color fills use now. */
  current: string;
  /** Colors used for fills, most recently used first, without the current one. The first `SLOTS` show. */
  recent: readonly string[];
  onPick: (color: string) => void;
  /** The strip slid out or back (the tour watches for it). */
  onOpenChange?: (open: boolean) => void;
  ref?: Ref<HTMLDivElement>;
}

/** Figma: swatches are 40px, 16px apart, with 8px before the first. */
const SWATCH = '40px';
const GAP = spacing.sm;
const LEAD = spacing.xs;
/** Open, the strip is this wide (Figma): three swatches and part of a fourth, which hints that it scrolls. */
const OPEN_WIDTH = '192px';
const CLOSED_WIDTH = `calc(${LEAD} + ${SWATCH})`;
/** How many recent colors the strip holds; slots not used yet show as empty swatches (dashed, like an open seat). */
export const SLOTS = 8;

/**
 * Figma "Recent Color Swatches": a strip on the left edge. Closed, it shows the current color; the handle slides it
 * out to show the colors used for fills, most recent nearest the handle. It grows no wider than Figma's, with the
 * farthest swatch cut off, and scrolls sideways to the rest.
 */
export function RecentColors({ ref, current, recent, onPick, onOpenChange }: RecentColorsProps) {
  const [open, setOpen] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const shown = recent.slice(0, SLOTS);
  const empty = SLOTS - shown.length;

  // Closing, scroll back so the current color is the one showing.
  useEffect(() => {
    if (!open) strip.current?.scrollTo({ left: 0 });
  }, [open]);

  return (
    <div ref={ref} {...stylex.props(styles.root)} data-testid="recent-colors">
      <div
        ref={strip}
        {...stylex.props(styles.strip, open && styles.open)}
        style={{ width: open ? OPEN_WIDTH : CLOSED_WIDTH }}
        id="recent-colors-strip"
        role="group"
        aria-label="Recent colors"
      >
        <span {...stylex.props(styles.swatch)}>
          <ColorSwatch color={current} size="large" variant="outline" aria-label="current color" />
        </span>
        {shown.map((c) => (
          // Out of reach while the strip is closed. Screen readers hear the color described, then what pressing does
          // ("light blue, use this color"), not its hex code.
          <span key={c} {...stylex.props(styles.swatch)} inert={!open}>
            <ColorPickerSwatch color={c} size="large" aria-label="use this color" onPress={() => onPick(c)} data-testid="recent-color" />
          </span>
        ))}
        {Array.from({ length: empty }, (_, i) => (
          <span key={`empty-${i}`} {...stylex.props(styles.swatch)} data-testid="recent-color-empty">
            <ColorSwatch size="large" variant="empty" />
          </span>
        ))}
      </div>
      <Button
        aria-label={open ? 'Hide recent colors' : 'Show recent colors'}
        aria-expanded={open}
        aria-controls="recent-colors-strip"
        onPress={() => {
          setOpen(!open);
          onOpenChange?.(!open);
        }}
        data-testid="recent-colors-handle"
        {...stylex.props(styles.handle)}
      >
        <span {...stylex.props(styles.bar)} />
      </Button>
    </div>
  );
}

const STRIP_HEIGHT = '63px';

const styles = stylex.create({
  root: {
    display: 'flex',
    alignItems: 'center',
  },
  strip: {
    boxSizing: 'border-box',
    display: 'flex',
    // The newest color sits nearest the handle, and the strip scrolls away from it.
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: GAP,
    height: STRIP_HEIGHT,
    paddingInlineStart: LEAD,
    overflow: 'hidden',
    scrollbarWidth: 'none',
    transitionProperty: 'width',
    transitionDuration: { default: duration.slow, '@media (prefers-reduced-motion: reduce)': '0s' },
    transitionTimingFunction: easing.standard,
    backgroundColor: color.background,
    borderBlockStyle: 'solid',
    borderBlockWidth: borderWidth.widthMd,
    borderBlockColor: color.border,
  },
  open: {
    overflowX: 'auto',
    overscrollBehaviorX: 'contain',
  },
  swatch: { display: 'flex', flexShrink: 0 },
  handle: {
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '27px',
    height: STRIP_HEIGHT,
    padding: 0,
    backgroundColor: color.background,
    borderStyle: 'solid',
    borderWidth: borderWidth.widthMd,
    borderInlineStartWidth: 0,
    borderColor: color.border,
    borderStartEndRadius: radius.radiusMd,
    borderEndEndRadius: radius.radiusMd,
    cursor: 'pointer',
    outline: 'none',
    WebkitTapHighlightColor: 'transparent',
    ':focus-visible': {
      outlineStyle: 'solid',
      outlineWidth: borderWidth.widthFocusRing,
      outlineColor: color.border,
      outlineOffset: '2px',
    },
  },
  bar: {
    width: '3px',
    height: '20px',
    borderRadius: '9px',
    backgroundColor: color.border,
  },
});
