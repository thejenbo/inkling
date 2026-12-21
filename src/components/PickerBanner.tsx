import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import { secondsLeft } from '../hooks/useCountdown';
import { PartyButton } from './PartyButton';

interface PickerBannerProps {
  identityColor: string;
  onPickForMe: () => void;
  /**
   * The last stretch of the pick (spec: the 0:30 nudge): how long it lasts and how much of it is left, in ms. The
   * banner then counts it down ("10 seconds left, or let Hue choose for you.", in step with the timer) instead of
   * "You're up to pick a page!", with a strip along its bottom draining to 0.
   */
  nudge?: { durationMs: number; msLeft: number } | null;
}

/**
 * The picker's "You’re up to pick a page!" line with "pick for me". In Figma this is a Themis Toast placed in the
 * layout, with Inkling's identity button as its action. Themis toasts only appear in a floating ToastRegion and
 * always use a Themis outline action, so this draws the same box with the Toast's tokens (logged in
 * docs/themis-gaps.md).
 *
 * For the last 30 seconds it becomes the nudge, with a timer strip like a Themis toast's, rather than a second toast
 * floating over it (Jenny, 2026-12-21).
 */
export function PickerBanner({ identityColor, onPickForMe, nudge }: PickerBannerProps) {
  return (
    <div {...stylex.props(styles.banner)} data-testid="picker-banner">
      {/* The seconds count down with the timer; screen readers hear the nudge once, as it starts, not every second. */}
      <p {...stylex.props(styles.message)} aria-hidden={nudge ? true : undefined}>
        {nudge ? nudgeText(secondsLeft(nudge.msLeft)) : 'You’re up to pick a page!'}
      </p>
      <span {...stylex.props(styles.visuallyHidden)} aria-live="polite">
        {nudge && <NudgeAnnouncement msLeft={nudge.msLeft} />}
      </span>
      {/* The button keeps its width; the message wraps instead (the nudge takes two lines). */}
      <span {...stylex.props(styles.action)}>
        <PartyButton voice="user" identityColor={identityColor} size="small" onPress={onPickForMe} data-testid="pick-for-me">
          pick for me
        </PartyButton>
      </span>
      {nudge && <TimerStrip durationMs={nudge.durationMs} msLeft={nudge.msLeft} />}
    </div>
  );
}

const nudgeText = (seconds: number) => `${seconds} ${seconds === 1 ? 'second' : 'seconds'} left, or let Hue choose for you.`;

/** The nudge as it was when it started, for screen readers: it doesn't change, so it's read once. */
function NudgeAnnouncement({ msLeft }: { msLeft: number }) {
  const [text] = useState(() => nudgeText(secondsLeft(msLeft)));
  return <>{text}</>;
}

/**
 * Themis Toast's timer strip: 4px along the bottom, inside the border, draining from the end to the start. One CSS
 * animation over the whole stretch, started part way through if the banner appears late (a reload), so it stays
 * smooth and in step with the countdown.
 */
function TimerStrip({ durationMs, msLeft }: { durationMs: number; msLeft: number }) {
  const [elapsed] = useState(() => Math.max(0, durationMs - msLeft));
  return (
    <span aria-hidden="true" {...stylex.props(styles.timerTrack)} data-testid="picker-banner-timer">
      <span {...stylex.props(styles.timer)} style={{ animationDuration: `${durationMs}ms`, animationDelay: `-${elapsed}ms` }} />
    </span>
  );
}

const drain = stylex.keyframes({ from: { width: '100%' }, to: { width: '0%' } });

const styles = stylex.create({
  banner: {
    position: 'relative',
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
    minWidth: 0,
    margin: 0,
    fontFamily: fontTheme.familyBody,
    fontSize: font.sizeSm,
    lineHeight: font.lineHeightSm,
    color: color.text,
  },
  action: { flexShrink: 0, display: 'flex' },
  visuallyHidden: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    margin: '-1px',
    padding: 0,
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
    borderWidth: 0,
  },
  // The strip's clip: the inside of the border (where absolute children already sit), with its rounded corners.
  timerTrack: {
    position: 'absolute',
    inset: 0,
    borderRadius: `max(0px, calc(${radius.radiusMd} - ${borderWidth.widthMandatory}))`,
    overflow: 'hidden',
    pointerEvents: 'none',
  },
  // Brand, as on Themis's info toasts.
  timer: {
    position: 'absolute',
    insetInlineStart: 0,
    bottom: 0,
    width: '100%',
    height: spacing['2xs'],
    backgroundColor: color.brand,
    animationName: drain,
    animationTimingFunction: 'linear',
    animationFillMode: 'forwards',
  },
});
