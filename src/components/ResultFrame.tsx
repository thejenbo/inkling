import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { color } from 'themis-ds/tokens/colorTheme.stylex';

import frameA from '../assets/frames/a_resized.svg?raw';
import frameB from '../assets/frames/b_resized.svg?raw';
import frameC from '../assets/frames/c_resized.svg?raw';
import frameD from '../assets/frames/d_resized.svg?raw';
import { type Box, type FrameArt, readFrame } from '../frameArt';
import type { SplotchShape } from './NameSplotch';

export type FrameShape = SplotchShape;

interface ResultFrameProps {
  /** Each seat has its own frame, matching its name splotch: the creator's is `a`, then `b`, `c`, `d`. */
  shape: FrameShape;
  /** The frame's slot width in px, which stands for its export's full width; the height follows the drawing. */
  width: number;
  /** The page, laid under the frame so it shows through the opening. */
  children: ReactNode;
}

/** Jenny's frame drawings (resized to suit the pages' 3:4), read for laying a page under them. */
const FRAMES: Record<FrameShape, FrameArt> = {
  a: readFrame(frameA),
  b: readFrame(frameB),
  c: readFrame(frameC),
  d: readFrame(frameD),
};

/** How wide a frame's opening is, against its export's full width. */
const opening = (shape: FrameShape) => FRAMES[shape].pageBox.width / FRAMES[shape].canvasWidth;

/**
 * Each drawing's size in its slot. Frame b's opening runs about 4% wider than the rest (it read as much bigger in the
 * gallery), so it's drawn smaller, to the others' average.
 */
const SIZE: Record<FrameShape, number> = {
  a: 1,
  b: (opening('a') + opening('c') + opening('d')) / 3 / opening('b'),
  c: 1,
  d: 1,
};

/** How tall a frame is drawn in a slot `width` wide. */
export function frameHeight(shape: FrameShape, width: number): number {
  const art = FRAMES[shape];
  return art.viewBox.height * (width / art.canvasWidth) * SIZE[shape];
}

/**
 * Figma "Result Frame": a hand-drawn picture frame with a finished page in it. The page lies under the frame, running
 * a little beneath it, and a white fill over the frame (all but its opening) keeps the page from showing anywhere
 * else. The drawing keeps its size relative to its export (frame b a little smaller: SIZE), centered across the
 * slot.
 */
export function ResultFrame({ shape, width, children }: ResultFrameProps) {
  const art = FRAMES[shape];
  const { viewBox: v, pageBox: p } = art;
  const drawnWidth = v.width * (width / art.canvasWidth) * SIZE[shape];
  return (
    <div {...stylex.props(styles.root)} style={{ width, height: frameHeight(shape, width) }}>
      <div {...stylex.props(styles.drawing)} style={{ width: drawnWidth, left: (width - drawnWidth) / 2 }}>
        <div {...stylex.props(styles.page)} style={boxStyle(p, v)}>
          {children}
        </div>
        <svg viewBox={`${v.x} ${v.y} ${v.width} ${v.height}`} aria-hidden="true" {...stylex.props(styles.over)}>
          <path d={art.band} fillRule="evenodd" {...stylex.props(styles.band)} />
          <path d={art.lines} {...stylex.props(styles.lines)} />
        </svg>
      </div>
    </div>
  );
}

/** A box inside the drawing, placed in percentages so it scales with the frame. */
const boxStyle = (b: Box, v: Box) => ({
  left: `${((b.x - v.x) / v.width) * 100}%`,
  top: `${((b.y - v.y) / v.height) * 100}%`,
  width: `${(b.width / v.width) * 100}%`,
  height: `${(b.height / v.height) * 100}%`,
});

const styles = stylex.create({
  root: {
    position: 'relative',
    flexShrink: 0,
  },
  drawing: {
    position: 'absolute',
    top: 0,
    bottom: 0,
  },
  page: {
    position: 'absolute',
  },
  over: {
    position: 'absolute',
    inset: 0,
    display: 'block',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  },
  band: { fill: color.background },
  lines: { fill: color.border },
});
