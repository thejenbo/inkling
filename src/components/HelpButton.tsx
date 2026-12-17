import * as stylex from '@stylexjs/stylex';
import type { RefObject } from 'react';
import { IconButton } from 'themis-ds';

import helpDoodle from '../assets/doodles/help.svg';

interface HelpButtonProps {
  // A ref object rather than any Ref: Themis is linked with its own copy of React's types, whose callback refs differ.
  ref?: RefObject<HTMLButtonElement | null>;
  onPress: () => void;
  /** Pulse a few times to point it out (after skipping the tour). Still with reduced motion. */
  pulse?: boolean;
}

/** Figma's "?" above undo and redo: a small Themis outline icon button that starts the tour again. */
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
      <span {...stylex.props(styles.doodle)} style={{ maskImage: `url("${helpDoodle}")`, WebkitMaskImage: `url("${helpDoodle}")` }} />
    </IconButton>
  );
}

const pulseKeyframes = stylex.keyframes({
  '0%': { transform: 'scale(1)' },
  '50%': { transform: 'scale(1.15)' },
  '100%': { transform: 'scale(1)' },
});

const styles = stylex.create({
  // Drawn as a mask in the text color, like the undo and redo doodles.
  doodle: {
    display: 'block',
    width: '9px',
    height: '18px',
    backgroundColor: 'currentColor',
    maskSize: '100% 100%',
    maskRepeat: 'no-repeat',
  },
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
