import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';

import { type FrameShape, ResultFrame } from './ResultFrame';

export interface GalleryPage {
  id: string;
  shape: FrameShape;
  /** Read out, like "jenbo’s page". */
  label: string;
  page: ReactNode;
}

interface GalleryProps {
  pages: readonly GalleryPage[];
  /** A page was tapped: show it on its own slide. */
  onOpen: (index: number) => void;
}

/**
 * Figma "Gallery": everyone's framed pages together, two by two, with no names, counts or anything ranked (spec:
 * Reveal: reactions, no awards). Tapping a page goes back to its slide.
 */
export function Gallery({ pages, onOpen }: GalleryProps) {
  return (
    <div {...stylex.props(styles.grid)} data-testid="gallery">
      {pages.map((p, i) => (
        <AriaButton key={p.id} aria-label={`See ${p.label}`} onPress={() => onOpen(i)} {...stylex.props(styles.cell, CELLS[i % 4])}>
          <ResultFrame shape={p.shape} width={WIDTH[p.shape]}>
            {p.page}
          </ResultFrame>
        </AriaButton>
      ))}
    </div>
  );
}

// Figma's gallery sizes per frame drawing, and each corner's nudge (the left column sits lower).
const WIDTH: Record<FrameShape, number> = { a: 154, b: 165, c: 162, d: 166 };

const styles = stylex.create({
  grid: {
    display: 'grid',
    gridTemplateColumns: 'auto auto',
    justifyContent: 'space-between',
    alignItems: 'end',
    width: '345px',
    // Figma: the second row tucks 8px up under the first.
    rowGap: 0,
  },
  cell: {
    display: 'flex',
    justifyContent: 'center',
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    outline: 'none',
    borderRadius: radius.radiusMd,
    ':focus-visible': {
      outlineStyle: 'solid',
      outlineWidth: borderWidth.widthFocusRing,
      outlineColor: color.border,
    },
  },
});

const cell = stylex.create({
  topLeft: { paddingTop: '24px', alignSelf: 'end' },
  topRight: { alignSelf: 'center' },
  bottomLeft: { paddingTop: '32px', alignSelf: 'end', marginTop: '-8px' },
  bottomRight: { alignSelf: 'end', marginTop: '-8px' },
});
const CELLS = [cell.topLeft, cell.topRight, cell.bottomLeft, cell.bottomRight];
