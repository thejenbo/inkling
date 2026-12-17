import * as stylex from '@stylexjs/stylex';

import heart from '../assets/stickers/heart.svg?raw';
import menuHeart from '../assets/stickers/menu-heart.svg';
import menuParty from '../assets/stickers/menu-party.svg';
import menuSkull from '../assets/stickers/menu-skull.svg';
import menuStar from '../assets/stickers/menu-star.svg';
import party from '../assets/stickers/party.svg?raw';
import skullFace from '../assets/stickers/skull-face.svg';
import skull from '../assets/stickers/skull.svg?raw';
import starFace from '../assets/stickers/star-face.svg';
import star from '../assets/stickers/star.svg?raw';
import type { Sticker } from '../party';

/** What a sticker is called when read out. */
export const STICKER_NAMES: Record<Sticker, string> = {
  heart: 'heart',
  party: 'party face',
  star: 'star',
  skull: 'skull',
};

interface Placed {
  /** The sticker with its outline in `currentColor` (the sender's identity color). */
  art: string;
  width: number;
  height: number;
  /** Drawn over the outline in Figma: the face, at its inset (top, right, bottom, left, %). */
  face?: { src: string; inset: [number, number, number, number] };
}

/** Sizes and layers from Figma "Sticker Reactions". */
export const PLACED: Record<Sticker, Placed> = {
  heart: { art: heart, width: 44, height: 39 },
  party: { art: party, width: 41, height: 46 },
  star: { art: star, width: 41, height: 41, face: { src: starFace, inset: [7.47, 7.58, 7.57, 7.52] } },
  skull: { art: skull, width: 35, height: 39, face: { src: skullFace, inset: [7.69, 8.57, 7.69, 8.57] } },
};

const MENU: Record<Sticker, { src: string; width: number; height: number }> = {
  heart: { src: menuHeart, width: 30, height: 26 },
  party: { src: menuParty, width: 25.39, height: 29 },
  star: { src: menuStar, width: 23.87, height: 25.88 },
  skull: { src: menuSkull, width: 23, height: 26 },
};

/**
 * A sticker someone put on a page, outlined in their identity color. The drawings are local, static SVG files from
 * the Figma export, inlined so the outline can follow the color. Decorative: the stack around it says who sent it.
 */
export function PlacedSticker({ sticker, color }: { sticker: Sticker; color: string }) {
  const s = PLACED[sticker];
  const [t, r, b, l] = s.face?.inset ?? [0, 0, 0, 0];
  return (
    <span {...stylex.props(styles.placed)} style={{ width: s.width, height: s.height, color }} aria-hidden="true">
      <span {...stylex.props(styles.fill)} dangerouslySetInnerHTML={{ __html: s.art }} />
      {s.face && (
        <span {...stylex.props(styles.faceBox)} style={{ inset: `${t}% ${r}% ${b}% ${l}%` }}>
          <img src={s.face.src} alt="" {...stylex.props(styles.face)} />
        </span>
      )}
    </span>
  );
}

/** The sticker as the reaction menu shows it, before anyone has sent it. */
export function MenuSticker({ sticker }: { sticker: Sticker }) {
  const s = MENU[sticker];
  return <img src={s.src} alt="" width={s.width} height={s.height} {...stylex.props(styles.menu)} />;
}

const styles = stylex.create({
  placed: {
    position: 'relative',
    display: 'block',
    flexShrink: 0,
  },
  fill: {
    position: 'absolute',
    inset: 0,
    lineHeight: 0,
    // The inlined SVG keeps its Figma size, which is the sticker's size.
  },
  faceBox: { position: 'absolute' },
  face: {
    display: 'block',
    width: '100%',
    height: '100%',
  },
  menu: { display: 'block' },
});
