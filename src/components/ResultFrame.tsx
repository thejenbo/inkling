import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';

import frameA from '../assets/frames/a.svg';
import frameB from '../assets/frames/b.svg';
import frameC from '../assets/frames/c.svg';
import frameD from '../assets/frames/d.svg';
import type { SplotchShape } from './NameSplotch';

export type FrameShape = SplotchShape;

interface ResultFrameProps {
  /** Each seat has its own frame, matching its name splotch: the creator's is `a`, then `b`, `c`, `d`. */
  shape: FrameShape;
  /** The frame's width in px; the height follows the drawing. */
  width: number;
  /** The page, laid into the frame's opening. */
  children: ReactNode;
}

/**
 * Figma "Result Frame": a hand-drawn picture frame with a finished page in its opening. The four drawings come from
 * Figma; the openings were measured from them.
 */
export function ResultFrame({ shape, width, children }: ResultFrameProps) {
  const frame = FRAMES[shape];
  return (
    <div {...stylex.props(styles.root)} style={{ width, height: (width * frame.height) / frame.width }}>
      <img src={frame.src} alt="" width={frame.width} height={frame.height} {...stylex.props(styles.art)} />
      <div {...stylex.props(styles.opening)} style={insetStyle(frame.opening, frame.width, frame.height)}>
        {children}
      </div>
    </div>
  );
}

interface Frame {
  src: string;
  width: number;
  height: number;
  /** The inside edge of the frame's inner line, in the drawing's px: top, right, bottom, left. */
  opening: [number, number, number, number];
}

// Measured from the drawings (the first dark pixel out from the middle). The page sits 3px inside that line.
const FRAMES: Record<FrameShape, Frame> = {
  a: { src: frameA, width: 290, height: 422, opening: [80, 47, 42, 40] },
  b: { src: frameB, width: 290, height: 379, opening: [42, 39, 39, 39] },
  c: { src: frameC, width: 290, height: 378, opening: [43, 44, 44, 40] },
  d: { src: frameD, width: 290, height: 366, opening: [41, 49, 42, 44] },
};

const INSIDE = 3;
const insetStyle = ([t, r, b, l]: Frame['opening'], w: number, h: number) => ({
  inset: `${((t + INSIDE) / h) * 100}% ${((r + INSIDE) / w) * 100}% ${((b + INSIDE) / h) * 100}% ${((l + INSIDE) / w) * 100}%`,
});

const styles = stylex.create({
  root: {
    position: 'relative',
    flexShrink: 0,
  },
  art: {
    position: 'absolute',
    inset: 0,
    display: 'block',
    width: '100%',
    height: '100%',
  },
  opening: {
    position: 'absolute',
  },
});
