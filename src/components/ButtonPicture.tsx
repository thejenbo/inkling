import * as stylex from '@stylexjs/stylex';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import checkDone from '../assets/doodles/check-done.svg';

/**
 * A small picture of the "i’m done" button, set in a line of text ("Tap [i’m done] when…"). It looks like the micro
 * toggle in the top bar, off or on, but it's only a picture: the text around it says what it is, so screen readers
 * hear its words as part of the sentence. Themis has no inline button picture yet (logged in docs/themis-gaps.md).
 */
export function ButtonPicture({ done }: { done: boolean }) {
  return (
    <span {...stylex.props(styles.picture, done && styles.on)}>
      {done ? 'done' : 'i’m done'}
      {done && <img src={checkDone} alt="" width={7} height={7} />}
    </span>
  );
}

const styles = stylex.create({
  picture: {
    boxSizing: 'border-box',
    display: 'inline-flex',
    alignItems: 'center',
    gap: spacing['2xs'],
    marginInline: spacing['2xs'],
    paddingInline: `calc(${spacing.xs} - ${borderWidth.widthMandatory})`,
    verticalAlign: 'middle',
    borderStyle: 'solid',
    borderWidth: borderWidth.widthMandatory,
    borderColor: color.border,
    borderRadius: radius.radiusMd,
    backgroundColor: color.background,
    color: color.text,
    fontFamily: fontTheme.familyBody,
    fontSize: font.size2xs,
    lineHeight: `calc(${font.lineHeightXs} - 2 * ${borderWidth.widthMandatory} + 4px)`,
    fontWeight: font.weightSemibold,
    whiteSpace: 'nowrap',
  },
  on: {
    borderColor: color.brand,
    backgroundColor: color.brand,
    color: color.textInverse,
  },
});
