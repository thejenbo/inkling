import * as stylex from '@stylexjs/stylex';
import type { Ref } from 'react';
import type { Color } from 'react-aria-components';
import { ColorArea, ColorSlider } from 'themis-ds';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';

interface ColorControlsProps {
  ref?: Ref<HTMLDivElement>;
  value: Color;
  onChange: (value: Color) => void;
  /** The player let go of the hue slider or the pad: the color they chose (counts as activity). */
  onChangeEnd: (value: Color, control: 'hue' | 'pad') => void;
}

/**
 * The bottom panel while coloring: a Themis hue slider, and under it a Themis color area for saturation and brightness.
 */
export function ColorControls({ ref, value, onChange, onChangeEnd }: ColorControlsProps) {
  return (
    <div ref={ref} {...stylex.props(styles.panel)} data-testid="color-controls">
      <ColorSlider channel="hue" aria-label="Hue" value={value} onChange={onChange} onChangeEnd={(c) => onChangeEnd(c, 'hue')} />
      <ColorArea
        aria-label="Saturation and brightness"
        value={value}
        onChange={onChange}
        onChangeEnd={(c) => onChangeEnd(c, 'pad')}
        xstyle={styles.area}
      />
    </div>
  );
}

const styles = stylex.create({
  panel: {
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.md,
    flexShrink: 0,
    backgroundColor: color.background,
    borderTopStyle: 'solid',
    borderTopWidth: borderWidth.widthMd,
    borderTopColor: color.border,
    paddingTop: spacing.md,
    paddingInline: spacing.md,
    // Figma: 34px under the pad, which also clears the home indicator.
    paddingBottom: 'max(34px, calc(env(safe-area-inset-bottom) + 10px))',
  },
  // Figma: a short pad (345×75) rather than Themis's default shape.
  area: {
    aspectRatio: 'auto',
    height: '75px',
  },
});
