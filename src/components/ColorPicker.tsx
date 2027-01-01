import * as stylex from '@stylexjs/stylex';
import { Label, Radio, RadioGroup } from 'react-aria-components';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { color as primitive } from 'themis-ds/tokens/primitives.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import checkRed from '../assets/doodles/check-a.svg';
import check from '../assets/doodles/check-b.svg';
import { IDENTITY_COLORS, type IdentityColorId } from '../identity';
import { ColorChip } from './ColorChip';

interface ColorPickerProps {
  label: string;
  value: IdentityColorId;
  onChange: (value: IdentityColorId) => void;
}

/** The "favorite color" choice on the setup card: eight Figma "Swatch"es as a single-select radio group. */
export function ColorPicker({ label, value, onChange }: ColorPickerProps) {
  const chosen = IDENTITY_COLORS.find((c) => c.id === value);
  return (
    <RadioGroup
      value={value}
      onChange={(v) => onChange(v as IdentityColorId)}
      orientation="horizontal"
      {...stylex.props(styles.group)}
    >
      {/* Figma: the chosen color's name beside the label, for anyone who can't tell the swatches apart by color. Hidden
          from screen readers, which already hear it from the chosen swatch ("red, selected"). */}
      <div {...stylex.props(styles.labelRow)}>
        <Label {...stylex.props(styles.label)}>{label}</Label>
        {chosen && (
          <ColorChip color={chosen.value} aria-hidden>
            {chosen.name}
          </ColorChip>
        )}
      </div>
      <div {...stylex.props(styles.grid)}>
        {IDENTITY_COLORS.map((c) => (
          <Radio key={c.id} value={c.id} aria-label={c.name} {...stylex.props(styles.radio)}>
            {({ isSelected, isFocusVisible }) => (
              <span {...stylex.props(styles.swatch, styles.fill(c.value), isFocusVisible && styles.focusVisible)}>
                {isSelected && <img src={c.id === 'red' ? checkRed : check} alt="" width={25} height={24} {...stylex.props(styles.check)} />}
              </span>
            )}
          </Radio>
        ))}
      </div>
    </RadioGroup>
  );
}

const SWATCH = '44px';
const ringOffset = spacing['3xs'];
const ringWidth = borderWidth.widthFocusRing;

const styles = stylex.create({
  group: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.xs,
    width: '100%',
  },
  labelRow: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing.xs,
  },
  label: {
    fontFamily: fontTheme.familyBody,
    fontSize: font.sizeLabel,
    lineHeight: font.lineHeightLabel,
    fontWeight: font.weightSemibold,
    color: color.text,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: `repeat(4, ${SWATCH})`,
    justifyContent: 'space-between',
    // Tighter on short screens (SHORT_SCREEN in src/hooks/useMediaQuery.ts), so setup fits without scrolling.
    rowGap: { default: spacing.md, '@media (max-height: 800px)': spacing.sm },
  },
  radio: {
    display: 'block',
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
  },
  swatch: {
    position: 'relative',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: SWATCH,
    height: SWATCH,
    borderStyle: 'solid',
    borderWidth: borderWidth.widthMd,
    borderColor: primitive.grayscale1000,
    borderRadius: radius.radiusSm,
    isolation: 'isolate',
  },
  fill: (value: string) => ({ backgroundColor: value }),
  check: { display: 'block' },
  // Themis's focus ring (2px black dashes over a white ring, outside the element). Themis doesn't export its
  // focusRing helper yet, so this mirrors it (logged in docs/themis-gaps.md).
  focusVisible: {
    outlineStyle: 'dashed',
    outlineWidth: ringWidth,
    outlineColor: primitive.grayscale1000,
    outlineOffset: ringOffset,
    '::before': {
      content: "''",
      position: 'absolute',
      zIndex: -1,
      inset: `calc(-1 * (${ringOffset} + ${ringWidth} + ${borderWidth.widthMd}))`,
      borderStyle: 'solid',
      borderWidth: ringWidth,
      borderColor: primitive.grayscale000,
      borderRadius: `calc(${radius.radiusSm} + ${ringOffset} + ${ringWidth})`,
      pointerEvents: 'none',
    },
  },
});
