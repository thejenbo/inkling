import * as stylex from '@stylexjs/stylex';
import type { Ref } from 'react';
import { IconButton } from 'themis-ds';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import redoDoodle from '../assets/doodles/redo.svg';
import undoDoodle from '../assets/doodles/undo.svg';

interface HistoryButtonsProps {
  ref?: Ref<HTMLDivElement>;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

/** Figma "IconButton Mutation" ×2: Themis outline icon buttons with a doodle and a small label under it. */
export function HistoryButtons({ ref, canUndo, canRedo, onUndo, onRedo }: HistoryButtonsProps) {
  return (
    <div ref={ref} {...stylex.props(styles.row)}>
      <IconButton aria-label="Undo" variant="outline" isDisabled={!canUndo} onPress={onUndo} data-testid="undo">
        <span {...stylex.props(styles.content)}>
          <Doodle src={undoDoodle} />
          <span {...stylex.props(styles.label)}>undo</span>
        </span>
      </IconButton>
      <IconButton aria-label="Redo" variant="outline" isDisabled={!canRedo} onPress={onRedo} data-testid="redo">
        <span {...stylex.props(styles.content)}>
          <Doodle src={redoDoodle} />
          <span {...stylex.props(styles.label)}>redo</span>
        </span>
      </IconButton>
    </div>
  );
}

/** Drawn as a mask in the text color, so the doodle follows Themis's enabled and disabled colors. */
function Doodle({ src }: { src: string }) {
  return <span {...stylex.props(styles.doodle)} style={{ maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")` }} />;
}

const styles = stylex.create({
  row: {
    display: 'flex',
    gap: '16px',
  },
  // 28px square, so with Themis's small padding (4px) and 2px border the button is Figma's 40×40.
  content: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    width: '28px',
    height: '28px',
  },
  doodle: {
    width: '21px',
    height: '18px',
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
