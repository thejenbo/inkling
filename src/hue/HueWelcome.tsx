import * as stylex from '@stylexjs/stylex';

import armRightWave from '../assets/hue/welcome/arm-right-wave.svg';
import confetti from '../assets/hue/welcome/confetti.svg';
import eyebrowLeft from '../assets/hue/welcome/eyebrow-left.svg';
import eyebrowRight from '../assets/hue/welcome/eyebrow-right.svg';
import eyes from '../assets/hue/welcome/eyes.svg';
import hatFill from '../assets/hue/welcome/hat-fill.svg';
import hatOutline from '../assets/hue/welcome/hat-outline.svg';
import head from '../assets/hue/welcome/head.svg';
import invitationFill from '../assets/hue/welcome/invitation-fill.svg';
import invitationOutline from '../assets/hue/welcome/invitation-outline.svg';
import inviteArmRightWave from '../assets/hue/welcome/invite-arm-right-wave.svg';
import inviteConfetti from '../assets/hue/welcome/invite-confetti.svg';
import inviteHead from '../assets/hue/welcome/invite-head.svg';
import invitePawLeft from '../assets/hue/welcome/invite-paw-left.svg';
import mouth from '../assets/hue/welcome/mouth.svg';
import pawLeft from '../assets/hue/welcome/paw-left.svg';
import pawRight from '../assets/hue/welcome/paw-right.svg';
import snout from '../assets/hue/welcome/snout.svg';

/**
 * Figma "Hue Welcome Animation Placeholder": Hue in a party hat peeking over the setup card, waving (`party`) or
 * holding an invitation (`party invite`). A still stand-in for the Rive animation to come, assembled from the Figma
 * layers at their exact positions. Decorative.
 */
export function HueWelcome({ variant, mirrored = false }: { variant: 'party' | 'party invite'; mirrored?: boolean }) {
  const parts = variant === 'party' ? PARTY : PARTY_INVITE;
  return (
    <div {...stylex.props(styles.root, mirrored && styles.mirrored)} aria-hidden="true">
      {parts.map((part, i) => (
        <div key={i} {...stylex.props(styles.box)} style={insetStyle(part.inset)}>
          {part.rotated ? (
            <img
              src={part.src}
              alt=""
              {...stylex.props(styles.rotated)}
              style={{ width: part.rotated.width, height: part.rotated.height, transform: `rotate(${part.rotated.deg}deg)` }}
            />
          ) : (
            <img src={part.src} alt="" {...stylex.props(styles.fill)} />
          )}
        </div>
      ))}
    </div>
  );
}

interface Part {
  src: string;
  /** Figma's inset (top, right, bottom, left) as percentages of the 219.362 × 98.012 frame. */
  inset: [number, number, number, number];
  /** Layers rotated in Figma: their unrotated size (px), centered in the inset box. */
  rotated?: { width: number; height: number; deg: number };
}

const insetStyle = ([t, r, b, l]: Part['inset']) => ({ inset: `${t}% ${r}% ${b}% ${l}%` });

const face: Part[] = [
  { src: snout, inset: [56.21, 47.24, 3.52, 28.87] },
  { src: mouth, inset: [86.66, 56.88, 7.2, 36.53] },
  { src: eyebrowLeft, inset: [59.32, 72.06, 36.46, 26.46] },
  { src: eyebrowRight, inset: [58.03, 47.85, 38.08, 51.08] },
  { src: pawRight, inset: [76.39, 18.1, 2.99, 68.68] },
];
const hat: Part[] = [
  { src: hatFill, inset: [2.53, 54.17, 50.98, 33.08] },
  { src: hatOutline, inset: [1.1, 52.77, 48.59, 31.98] },
];

const PARTY: Part[] = [
  { src: confetti, inset: [-3.15, 0.38, -2.94, 56.84], rotated: { width: 76.17, height: 89.54, deg: 12.58 } },
  { src: head, inset: [15.01, 36.77, -6.25, 16.85], rotated: { width: 99.81, height: 87.21, deg: 1.29 } },
  { src: pawLeft, inset: [80.41, 86.83, -0.27, 0] },
  ...face,
  { src: armRightWave, inset: [42.58, 15.02, -8.91, 66.93] },
  { src: eyes, inset: [63.86, 48.69, 28.89, 28.42] },
  ...hat,
];

const PARTY_INVITE: Part[] = [
  { src: inviteConfetti, inset: [0, 0, 0, 62] },
  { src: inviteHead, inset: [15.01, 36.78, -5.23, 16.86], rotated: { width: 99.83, height: 86.21, deg: 1.29 } },
  { src: invitePawLeft, inset: [80.41, 86.83, -0.27, 0] },
  ...face,
  { src: inviteArmRightWave, inset: [42.58, 15.02, -4.83, 66.93] },
  { src: eyes, inset: [63.86, 48.69, 28.89, 28.42] },
  { src: invitationFill, inset: [35.32, 10.03, 37.23, 73.92] },
  { src: invitationOutline, inset: [33.39, 8.87, 35.27, 72.71] },
  ...hat,
];

const styles = stylex.create({
  root: {
    position: 'relative',
    width: '219.362px',
    height: '98.012px',
    overflow: 'hidden',
    flexShrink: 0,
  },
  // On the setup screen the placeholder is flipped so Hue waves from the left.
  mirrored: { transform: 'scaleX(-1)' },
  box: {
    position: 'absolute',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fill: { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' },
  rotated: { flexShrink: 0, display: 'block' },
});
