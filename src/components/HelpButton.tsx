import * as stylex from '@stylexjs/stylex';
import type { RefObject } from 'react';
import { IconButton } from 'themis-ds';

import helpDoodle from '../assets/doodles/help.svg';
import { DoodleLabel } from './DoodleLabel';

interface HelpButtonProps {
  // A ref object rather than any Ref: Themis is linked with its own copy of React's types, whose callback refs differ.
  ref?: RefObject<HTMLButtonElement | null>;
  onPress: () => void;
  /** Pulse a few times to point it out (after skipping the tour). Still with reduced motion. */
  pulse?: boolean;
}

/**
 * The "?" above undo and redo, labeled "help" and the same 40px size as them (the spec's version; Figma has a
 * smaller unlabeled one): a Themis outline icon button that starts the tour again.
 */
export function HelpButton({ ref, onPress, pulse = false }: HelpButtonProps) {
  return (
    <IconButton
      ref={ref}
      aria-label="Help: show the coloring tips"
      variant="outline"
      onPress={onPress}
      data-testid="help"
      xstyle={pulse && styles.pulse}
    >
      <DoodleLabel src={helpDoodle} width={9} height={18} label="help" />
    </IconButton>
  );
}

const pulseKeyframes = stylex.keyframes({
  '0%': { transform: 'scale(1)' },
  '50%': { transform: 'scale(1.15)' },
  '100%': { transform: 'scale(1)' },
});

const styles = stylex.create({
  pulse: {
    animationName: {
      default: pulseKeyframes,
      '@media (prefers-reduced-motion: reduce)': 'none',
    },
    animationDuration: '700ms',
    animationIterationCount: 3,
    animationTimingFunction: 'ease-in-out',
  },
});
