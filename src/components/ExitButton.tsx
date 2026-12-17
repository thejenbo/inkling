import * as stylex from '@stylexjs/stylex';
import { IconButton } from 'themis-ds';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import exitDoodle from '../assets/doodles/exit.svg';

interface ExitButtonProps {
  onPress?: () => void;
}

/** Figma "IconButton Mutation" (exit): a Themis outline IconButton with a doodled arrow and a small "exit" label. */
export function ExitButton({ onPress }: ExitButtonProps) {
  return (
    <IconButton aria-label="Exit the party" variant="outline" tone="neutral" size="medium" onPress={onPress}>
      <span {...stylex.props(styles.content)}>
        <img src={exitDoodle} alt="" width={23} height={7} {...stylex.props(styles.doodle)} />
        <span {...stylex.props(styles.label)}>exit</span>
      </span>
    </IconButton>
  );
}

const styles = stylex.create({
  content: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: spacing['2xs'],
  },
  doodle: { display: 'block' },
  label: {
    fontFamily: fontTheme.familyHeading,
    fontWeight: font.weightSemibold,
    // Figma sets this label at 11px, between the 10px and 12px steps of the type scale.
    fontSize: '11px',
    lineHeight: 'normal',
  },
});
