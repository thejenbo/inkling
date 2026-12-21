import * as stylex from '@stylexjs/stylex';
import type { Ref } from 'react';
import { IconButton } from 'themis-ds';

import redoDoodle from '../assets/doodles/redo.svg';
import undoDoodle from '../assets/doodles/undo.svg';
import { DoodleLabel } from './DoodleLabel';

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
        <DoodleLabel src={undoDoodle} width={21} height={18} label="undo" />
      </IconButton>
      <IconButton aria-label="Redo" variant="outline" isDisabled={!canRedo} onPress={onRedo} data-testid="redo">
        <DoodleLabel src={redoDoodle} width={21} height={18} label="redo" />
      </IconButton>
    </div>
  );
}

const styles = stylex.create({
  row: {
    display: 'flex',
    gap: '16px',
  },
});
