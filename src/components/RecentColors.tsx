import * as stylex from '@stylexjs/stylex';
import { type Ref, useState } from 'react';
import { Button } from 'react-aria-components';
import { ColorPickerSwatch, ColorSwatch } from 'themis-ds';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';

interface RecentColorsProps {
  /** The color fills use now. */
  current: string;
  /** Colors used before, newest first, without the current one. */
  recent: readonly string[];
  onPick: (color: string) => void;
  /** The strip slid out or back (the tour watches for it). */
  onOpenChange?: (open: boolean) => void;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Figma "Recent Color Swatches": a strip on the left edge. Closed, it shows the current color; the handle slides it
 * out to show the colors used before, newest nearest the handle.
 */
export function RecentColors({ ref, current, recent, onPick, onOpenChange }: RecentColorsProps) {
  const [open, setOpen] = useState(false);
  const shown = open ? recent : [];
  return (
    <div ref={ref} {...stylex.props(styles.root)} data-testid="recent-colors">
      <div {...stylex.props(styles.strip)} id="recent-colors-strip">
        <span {...stylex.props(styles.swatch)}>
          <ColorSwatch color={current} size="large" variant="outline" aria-label="Current color" />
        </span>
        {shown.map((c) => (
          <ColorPickerSwatch
            key={c}
            color={c}
            size="large"
            aria-label={`Use ${c}`}
            onPress={() => onPick(c)}
            data-testid="recent-color"
          />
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
    // The newest color sits nearest the handle.
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing.sm,
    height: STRIP_HEIGHT,
    paddingInline: spacing.sm,
    backgroundColor: color.background,
    borderBlockStyle: 'solid',
    borderBlockWidth: borderWidth.widthMd,
    borderBlockColor: color.border,
  },
  swatch: { display: 'flex' },
  handle: {
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '27px',
    height: STRIP_HEIGHT,
    padding: 0,
    marginInlineStart: `calc(-1 * ${borderWidth.widthMd})`,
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
