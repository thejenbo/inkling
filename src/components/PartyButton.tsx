import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { Button, type ButtonProps } from 'themis-ds';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { color as primitive } from 'themis-ds/tokens/primitives.stylex';

import arrowRight from '../assets/doodles/arrow-right.svg';
import { IdentityScope } from './IdentityScope';

interface PartyButtonProps extends Omit<ButtonProps, 'variant' | 'tone' | 'iconRight' | 'children'> {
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
  /**
   * Keep the full identity color while disabled, for a `user` button that shows a status rather than an action
   * (Figma: "starting in 9…" during the lobby countdown). It still can't be pressed.
   */
  statusLook?: boolean;
  children: ReactNode;
}

/**
 * Figma "Button Mutation": a Themis outline Button (neutral tone, medium size) with Inkling's label font, an optional
 * doodled arrow, and, for the player's own actions, their identity color as the fill, with a thin white outline
 * around the label.
 *
 * Disabled, a `user` button keeps its identity color (Figma: the color and label at 70% on white, with a dark grey
 * border) instead of Themis's grey disabled look. Inkling's own voice keeps the Themis default.
 */
export function PartyButton({
  voice,
  identityColor,
  arrow = false,
  fullWidth = false,
  statusLook = false,
  size = 'medium',
  children,
  ...props
}: PartyButtonProps) {
  const isUser = voice === 'user';
  const faded = isUser && props.isDisabled && !statusLook;
  return (
    <IdentityScope color={isUser ? (identityColor ?? null) : null} headingLabels>
      <Button
        {...props}
        variant="outline"
        tone="neutral"
        size={size}
        iconRight={arrow ? <img src={arrowRight} alt="" width={35} height={10} {...stylex.props(styles.arrow, faded && styles.faded)} /> : undefined}
        xstyle={fullWidth ? styles.fullWidth : undefined}
        disabledXstyle={isUser ? (statusLook ? identityDisabled.status : identityDisabled.surface) : undefined}
      >
        {/* On an identity color, the black label gets a thin white outline (Jenny, 2026-12-21), like the name splotches'. */}
        {isUser ? <span {...stylex.props(styles.outlined)}>{children}</span> : children}
      </Button>
    </IdentityScope>
  );
}

const styles = stylex.create({
  fullWidth: { width: '100%' },
  arrow: { display: 'block' },
  faded: { opacity: 0.7 },
  // Painted under the letters, so 1.5px of white shows around each one without thinning it.
  outlined: {
    WebkitTextStrokeWidth: '3px',
    WebkitTextStrokeColor: primitive.grayscale000,
    paintOrder: 'stroke fill',
  },
});

/**
 * Figma's disabled identity button: the identity color and label at 70% over white, and a grayscale 700 border.
 * Inside an IdentityScope, `color.background` is the player's color.
 */
const identityDisabled = stylex.create({
  surface: {
    backgroundColor: `color-mix(in srgb, ${color.background} 70%, ${primitive.grayscale000})`,
    color: `color-mix(in srgb, ${color.text} 70%, transparent)`,
    '::after': { borderColor: primitive.grayscale700 },
  },
  // The enabled colors, for `statusLook`.
  status: {
    backgroundColor: color.background,
    color: color.text,
    '::after': { borderColor: color.border },
  },
});
