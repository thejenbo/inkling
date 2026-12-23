import * as stylex from '@stylexjs/stylex';
import { lazy, Suspense, useState } from 'react';

import { HueReaction, type HueReactionPose } from './HueReaction';

// The Rive runtime is large, so it loads after the screen does.
const RiveReactions = lazy(() => import('./RiveReactions'));

interface HueRevealReactionProps {
  /** The reaction to show, or none (between pages, and on the gallery). */
  pose: HueReactionPose | null;
}

/**
 * Hue at the bottom of the reveal, reacting to the page on screen: he pops up with a reaction on a loop, and pops down
 * when you swipe away. Laid out on Figma's 200 × 157 "Hue Reaction Animation Placeholder" box; the still poses stand
 * in with reduced motion on, and if the animation can't load. Decorative.
 */
export function HueRevealReaction({ pose }: HueRevealReactionProps) {
  const [reduceMotion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [failed, setFailed] = useState(false);
  if (reduceMotion || failed) return pose ? <HueReaction pose={pose} /> : null;
  return (
    <div {...stylex.props(styles.box)}>
      <Suspense fallback={null}>
        <RiveReactions pose={pose} onLoadError={() => setFailed(true)} xstyle={styles.rive} />
      </Suspense>
    </div>
  );
}

// The artboard is 456 × 874 with Hue on its bottom edge, his body from x 42 to 414 (measured from the file). Scaled so
// his body is as wide as in Figma's box (all of it but 3.62% on the left), with its right edge on the box's.
// (StyleX needs the numbers worked out here: k = 192.74 / 372 = 0.5181.)
const styles = stylex.create({
  box: {
    position: 'relative',
    width: '200px',
    height: '157px',
    pointerEvents: 'none',
  },
  rive: {
    position: 'absolute',
    bottom: 0,
    // (456 - 414) × k
    right: '-21.76px',
    // 456 × k and 874 × k
    width: '236.26px',
    height: '452.83px',
  },
});
