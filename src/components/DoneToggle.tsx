import * as stylex from '@stylexjs/stylex';
import { ToggleButton } from 'themis-ds';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import checkDone from '../assets/doodles/check-done.svg';

interface DoneToggleProps {
  isDone: boolean;
  onChange: (done: boolean) => void;
}

/**
 * Figma "Toggle Button Mutation": a medium Themis ToggleButton reading "I’m done", or "done ✓" once on (Figma V2,
 * 2026-12-30; it was a micro "i’m done"). Figma changes the label with the state; screen readers hear one name
 * ("I'm done") with pressed or not pressed.
 *
 * Figma keeps it in type/button/micro (2xs on an xs line) with 8px padding all round and 4px before the check, so
 * 32px tall. Themis's buttons keep the standard label type, so the content sets its own (logged in
 * docs/themis-gaps.md); medium's 8px block padding is Figma's.
 */
export function DoneToggle({ isDone, onChange }: DoneToggleProps) {
  return (
    <ToggleButton size="medium" aria-label="I'm done" isSelected={isDone} onChange={onChange} data-testid="done-toggle">
      <span {...stylex.props(styles.content)}>
        {isDone ? 'done' : 'I’m done'}
        {isDone && <img src={checkDone} alt="" width={7} height={7} />}
      </span>
    </ToggleButton>
  );
}

const styles = stylex.create({
  content: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: spacing['2xs'],
    // Themis pads the label 16px on each side; Figma's micro toggle uses 8px.
    marginInline: `calc(${spacing.xs} - ${spacing.sm})`,
    fontSize: font.size2xs,
    lineHeight: font.lineHeightXs,
  },
});
