import * as stylex from '@stylexjs/stylex';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import { PartyButton } from './PartyButton';

interface PickerBannerProps {
  identityColor: string;
  onPickForMe: () => void;
}

/**
 * The picker's "You’re up to pick a page!" line with "pick for me". In Figma this is a Themis Toast placed in the
 * layout, with Inkling's identity button as its action. Themis toasts only appear in a floating ToastRegion and
 * always use a Themis outline action, so this draws the same box with the Toast's tokens (logged in
 * docs/themis-gaps.md).
 */
export function PickerBanner({ identityColor, onPickForMe }: PickerBannerProps) {
  return (
    <div {...stylex.props(styles.banner)} data-testid="picker-banner">
      <p {...stylex.props(styles.message)}>You’re up to pick a page!</p>
      <PartyButton voice="user" identityColor={identityColor} size="small" onPress={onPickForMe} data-testid="pick-for-me">
        pick for me
      </PartyButton>
    </div>
  );
}

const styles = stylex.create({
  banner: {
    boxSizing: 'border-box',
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: '48px',
    paddingBlock: spacing.xs,
    paddingInline: spacing.sm,
    backgroundColor: color.background,
    borderStyle: 'solid',
    borderWidth: borderWidth.widthMandatory,
    borderColor: color.border,
    borderRadius: radius.radiusMd,
  },
  message: {
    flexGrow: 1,
    margin: 0,
    fontFamily: fontTheme.familyBody,
    fontSize: font.sizeSm,
    lineHeight: font.lineHeightSm,
    color: color.text,
  },
});
