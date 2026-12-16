import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { Button, type ButtonProps } from 'themis-ds';

import arrowRight from '../assets/doodles/arrow-right.svg';
import { IdentityScope } from './IdentityScope';

interface PartyButtonProps extends Omit<ButtonProps, 'variant' | 'tone' | 'size' | 'iconRight' | 'children'> {
  /**
   * Whose button it is. `user`: filled with the player's identity color (their own actions, like "start the party").
   * `inkling`: black and white, for Inkling's voice (like "Okay, got it!").
   */
  voice: 'user' | 'inkling';
  /** The player's identity color. Required for the `user` voice. */
  identityColor?: string;
  /** Show the doodled arrow after the label, for buttons that move the party forward. */
  arrow?: boolean;
  /** Stretch to the width of the container. */
  fullWidth?: boolean;
  children: ReactNode;
}

/**
 * Figma "Button Mutation": a Themis outline Button (neutral tone, medium size) with Inkling's label font, an optional
 * doodled arrow, and, for the player's own actions, their identity color as the fill.
 */
export function PartyButton({ voice, identityColor, arrow = false, fullWidth = false, children, ...props }: PartyButtonProps) {
  return (
    <IdentityScope color={voice === 'user' ? (identityColor ?? null) : null} headingLabels>
      <Button
        {...props}
        variant="outline"
        tone="neutral"
        size="medium"
        iconRight={arrow ? <img src={arrowRight} alt="" width={35} height={10} {...stylex.props(styles.arrow)} /> : undefined}
        xstyle={fullWidth ? styles.fullWidth : undefined}
      >
        {children}
      </Button>
    </IdentityScope>
  );
}

const styles = stylex.create({
  fullWidth: { width: '100%' },
  arrow: { display: 'block' },
});
