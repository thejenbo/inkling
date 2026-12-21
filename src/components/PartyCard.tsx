import * as stylex from '@stylexjs/stylex';
import type { FormEvent, ReactNode } from 'react';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';

interface PartyCardProps {
  children: ReactNode;
  /** Makes the card a form (setup). */
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  /**
   * Figma's lobby card is 338px wide, centered, where the setup card fills the 345px column.
   * @default 'setup'
   */
  layout?: 'setup' | 'lobby';
  'data-testid'?: string;
}

/** Figma "Party Card": the white card Hue peeks over, on the setup and lobby screens. */
export function PartyCard({ children, onSubmit, layout = 'setup', 'data-testid': testId }: PartyCardProps) {
  const props = { ...stylex.props(styles.card, layout === 'lobby' && styles.lobby), 'data-testid': testId };
  return onSubmit ? (
    <form {...props} onSubmit={onSubmit}>
      {children}
    </form>
  ) : (
    <div {...props}>{children}</div>
  );
}

const styles = stylex.create({
  card: {
    boxSizing: 'border-box',
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    // Tighter on short screens (SHORT_SCREEN in src/hooks/useMediaQuery.ts), so setup fits without scrolling.
    gap: { default: spacing.md, '@media (max-height: 800px)': spacing.sm },
    padding: { default: spacing.md, '@media (max-height: 800px)': spacing.sm },
    backgroundColor: color.background,
    borderStyle: 'solid',
    borderWidth: borderWidth.widthMd,
    borderColor: color.border,
    borderRadius: radius.radiusLg,
  },
  lobby: {
    width: '338px',
    maxWidth: '100%',
    alignSelf: 'center',
  },
});
