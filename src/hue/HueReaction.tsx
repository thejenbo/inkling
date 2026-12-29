import * as stylex from '@stylexjs/stylex';

import body from '../assets/hue/reactions/body.svg';
import eyebrowLeft from '../assets/hue/reactions/eyebrow-left.svg';
import eyebrowRight from '../assets/hue/reactions/eyebrow-right.svg';
import hat from '../assets/hue/reactions/hat.svg';
import heartEyes from '../assets/hue/reactions/heart-eyes.svg';
import mouth from '../assets/hue/reactions/mouth.svg';
import pawLeft from '../assets/hue/reactions/paw-left.svg';
import pawRight from '../assets/hue/reactions/paw-right.svg';
import starEyes from '../assets/hue/reactions/star-eyes.svg';
import starGlint from '../assets/hue/reactions/star-glint.svg';
import sunglassesEyes from '../assets/hue/reactions/sunglasses-eyes.svg';
import sunglasses from '../assets/hue/reactions/sunglasses.svg';
import wowEyes from '../assets/hue/reactions/wow-eyes.svg';

/** The four reactions (Figma's poses, and the Rive file's machines). The party engine picks one per page. */
export type { HueReaction as HueReactionPose } from '../party/rules';
import type { HueReaction as HueReactionPose } from '../party/rules';

/**
 * Figma "Hue Reaction Animation Placeholder": Hue peeking up from the bottom of a reveal slide, reacting to the page
 * (cool shades, star eyes, heart eyes or wide eyes), still. Assembled from the Figma layers at their exact positions.
 * `HueRevealReaction` animates him and shows this with reduced motion on, or if the animation can't load. Decorative.
 */
export function HueReaction({ pose }: { pose: HueReactionPose }) {
  return (
    <div {...stylex.props(styles.root)} aria-hidden="true" data-testid="hue-reaction" data-pose={pose}>
      {POSES[pose].map((part, i) => (
        <div key={i} {...stylex.props(styles.box)} style={insetStyle(part.inset)}>
          <img src={part.src} alt="" {...stylex.props(styles.fill)} />
        </div>
      ))}
    </div>
  );
}

interface Part {
  src: string;
  /** Figma's inset (top, right, bottom, left) as percentages of the 200 × 157 frame. */
  inset: [number, number, number, number];
}

const insetStyle = ([t, r, b, l]: Part['inset']) => ({ inset: `${t}% ${r}% ${b}% ${l}%` });

const base: Part[] = [
  { src: body, inset: [0, 0.01, 0.22, 3.62] },
  { src: pawRight, inset: [84.57, 24.47, -0.09, 56.9] },
  { src: pawLeft, inset: [84.57, 75.52, -0.09, 5.86] },
];
const hatPart: Part = { src: hat, inset: [20.92, 30.2, 62.84, 50.54] };
const mouthPart: Part = { src: mouth, inset: [64.37, 63.7, 28.21, 24.64] };
const eyebrows: Part[] = [
  { src: eyebrowLeft, inset: [24.83, 57.94, 73.53, 40.22] },
  { src: eyebrowRight, inset: [39.08, 42.43, 58.62, 56.34] },
];

// Layer order follows each Figma variant (later layers on top).
const POSES: Record<HueReactionPose, Part[]> = {
  sunglasses: [
    ...base,
    { src: sunglasses, inset: [24.83, 43.18, 50.13, 33.88] },
    hatPart,
    { src: sunglassesEyes, inset: [26.9, 47.12, 50.21, 33.88] },
    mouthPart,
    ...eyebrows,
  ],
  stars: [
    ...base,
    hatPart,
    { src: starGlint, inset: [41.31, 49.76, 53.05, 47.75] },
    mouthPart,
    { src: starEyes, inset: [26.9, 44.49, 48.57, 33.7] },
    ...eyebrows,
  ],
  hearts: [...base, hatPart, mouthPart, { src: heartEyes, inset: [28.97, 47.02, 51.81, 36.05] }, ...eyebrows],
  wow: [...base, hatPart, { src: wowEyes, inset: [26.9, 47.12, 50.21, 33.88] }, mouthPart, ...eyebrows],
};

const styles = stylex.create({
  root: {
    position: 'relative',
    width: '200px',
    height: '157px',
    overflow: 'hidden',
    pointerEvents: 'none',
  },
  box: { position: 'absolute' },
  fill: {
    position: 'absolute',
    inset: 0,
    display: 'block',
    width: '100%',
    height: '100%',
    maxWidth: 'none',
  },
});
