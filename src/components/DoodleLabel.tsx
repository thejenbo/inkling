import * as stylex from '@stylexjs/stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

interface DoodleLabelProps {
  /** The doodle's SVG, drawn as a mask in the text color so it follows Themis's enabled and disabled colors. */
  src: string;
  /** The doodle's size in px. */
  width: number;
  height: number;
  label: string;
}

/**
 * The inside of Figma's "IconButton Mutation" on the coloring screen (help, undo, redo): a doodle with a small label
 * under it, in a 32px square, so with Themis's small IconButton padding (4px a side; the border is drawn inside it)
 * the button is Figma's 40×40.
 */
export function DoodleLabel({ src, width, height, label }: DoodleLabelProps) {
  return (
    <span {...stylex.props(styles.content)}>
      <span
        {...stylex.props(styles.doodle)}
        style={{ width, height, maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")` }}
      />
      <span {...stylex.props(styles.label)}>{label}</span>
    </span>
  );
}

const styles = stylex.create({
  content: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
  },
  doodle: {
    flexShrink: 0,
    backgroundColor: 'currentColor',
    maskSize: '100% 100%',
    maskRepeat: 'no-repeat',
  },
  label: {
    fontFamily: fontTheme.familyHeading,
    fontWeight: font.weightSemibold,
    // Same small label as the exit button and timer (Figma: 11px).
    fontSize: '11px',
    lineHeight: '10px',
  },
});
