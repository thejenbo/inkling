import * as stylex from '@stylexjs/stylex';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import { formatClock } from '../hooks/useCountdown';

interface TimerProps {
  seconds: number;
  /** What the time counts down to, for screen readers, e.g. "until the party starts". */
  label: string;
}

/**
 * Figma "Timer": the party clock in the top bar's right slot. `role="timer"` isn't announced on every tick, so screen
 * readers hear it when they reach it rather than every second.
 */
export function Timer({ seconds, label }: TimerProps) {
  return (
    <div role="timer" aria-label={`${formatClock(seconds)} ${label}`} {...stylex.props(styles.timer)}>
      <span aria-hidden="true">{formatClock(seconds)}</span>
    </div>
  );
}

const styles = stylex.create({
  timer: {
    boxSizing: 'border-box',
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.background,
    borderStyle: 'solid',
    borderWidth: borderWidth.widthSm,
    borderColor: color.border,
    borderRadius: radius.radiusMd,
    fontFamily: fontTheme.familyHeading,
    fontWeight: font.weightSemibold,
    // Same small label size as the exit button's "exit" (Figma: 11px).
    fontSize: '11px',
    color: color.text,
    fontVariantNumeric: 'tabular-nums',
  },
});
