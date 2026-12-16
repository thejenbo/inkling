import * as stylex from '@stylexjs/stylex';
import { Button } from 'react-aria-components';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { color as primitive } from 'themis-ds/tokens/primitives.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import infoDoodle from '../assets/doodles/info.svg';

/** Figma "About Coloring Party Modal Trigger": the "how does this work?" link under the setup card. */
export function HowItWorksLink({ onPress }: { onPress: () => void }) {
  return (
    <Button onPress={onPress} {...stylex.props(styles.root)}>
      {({ isFocusVisible }) => (
        <span {...stylex.props(styles.inner, isFocusVisible && styles.focusVisible)}>
          <img src={infoDoodle} alt="" width={13} height={12} {...stylex.props(styles.icon)} />
          <span {...stylex.props(styles.label)}>how does this work?</span>
        </span>
      )}
    </Button>
  );
}

const styles = stylex.create({
  root: {
    // A 44px-tall touch area around the small link (Themis's minimum touch target).
    minHeight: '44px',
    display: 'inline-flex',
    alignItems: 'center',
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    cursor: 'pointer',
    outlineStyle: 'none',
    WebkitTapHighlightColor: 'transparent',
  },
  inner: {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    gap: spacing['2xs'],
    paddingInline: spacing['2xs'],
    borderRadius: radius.radiusSm,
    backgroundColor: color.background,
  },
  icon: { display: 'block' },
  label: {
    fontFamily: fontTheme.familyBody,
    fontSize: font.sizeCaption,
    lineHeight: font.lineHeightCaption,
    color: color.brand,
    textDecorationLine: 'underline',
  },
  focusVisible: {
    outlineStyle: 'dashed',
    outlineWidth: borderWidth.widthFocusRing,
    outlineColor: primitive.grayscale1000,
    outlineOffset: spacing['3xs'],
  },
});
