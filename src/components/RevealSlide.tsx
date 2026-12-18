import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';

import sparkles from '../assets/frames/sparkles.svg';
import type { Sticker } from '../party';
import { STICKERS } from '../party';
import { NameSplotch } from './NameSplotch';
import { type FrameShape, frameHeight, ResultFrame } from './ResultFrame';
import { ReactButton } from './ReactButton';
import { type StackSpot, type StickerSender, StickerStack } from './StickerStack';

interface RevealSlideProps {
  /** The page owner's seat shape: their frame and name splotch. */
  shape: FrameShape;
  ownerName: string;
  ownerColor: string;
  /** The finished page. */
  page: React.ReactNode;
  /** Who sent each sticker to this page, oldest first. */
  stickers: Record<Sticker, StickerSender[]>;
  /** Present while the viewer can still react (they colored this round and haven't moved on to the gallery). */
  react?: { pageName: string; sent: ReadonlySet<Sticker>; onReact: (sticker: Sticker) => void };
}

/**
 * Figma "Framed User Result": one player's page in its frame, their name splotch on top, everyone's stickers in the
 * corners, and the react button below. Laid out on Figma's 388 × 500 box.
 *
 * Figma also has "save" and "share" buttons here; downloads and sharing are Later in the spec, so they're left out
 * (logged in docs/discrepancies.md).
 */
export function RevealSlide({ shape, ownerName, ownerColor, page, stickers, react }: RevealSlideProps) {
  const [open, setOpen] = useState<Sticker | null>(null);
  const frame = LAYOUT[shape];
  return (
    <div {...stylex.props(styles.root)}>
      <img src={sparkles} alt="" width={390} height={273} {...stylex.props(styles.sparkles)} />
      <div {...stylex.props(styles.frame)} style={{ top: frame.frameTop }}>
        <ResultFrame shape={shape} width={FRAME_WIDTH}>
          {page}
        </ResultFrame>
      </div>
      <div {...stylex.props(styles.splotch)} style={{ left: frame.splotch.x, top: frame.splotch.y }}>
        <NameSplotch shape={shape} size="medium" label={ownerName} identityColor={ownerColor} />
      </div>
      {STICKERS.map((s) =>
        stickers[s].length > 0 ? (
          <StickerStack
            key={s}
            sticker={s}
            senders={stickers[s]}
            isOpen={open === s}
            onToggle={() => setOpen((o) => (o === s ? null : s))}
            spot={SPOTS[s]}
          />
        ) : null,
      )}
      {react && (
        <div {...stylex.props(styles.actions)}>
          <ReactButton pageName={react.pageName} sent={react.sent} onReact={react.onReact} />
        </div>
      )}
    </div>
  );
}

// From the four Figma reveal frames: every frame ends at y 476 (16px under the actions row), and each splotch sits on
// its frame's top edge, this far above it. Jenny's resized frames differ in height, so where each starts follows from
// its drawing.
const FRAME_WIDTH = 290;
const FRAME_BOTTOM = 476;
const SPLOTCH: Record<FrameShape, { x: number; above: number }> = {
  a: { x: 119, above: 44 },
  b: { x: 107, above: 92 },
  c: { x: 102, above: 80 },
  d: { x: 111, above: 88 },
};
const LAYOUT = Object.fromEntries(
  (Object.keys(SPLOTCH) as FrameShape[]).map((shape) => {
    const frameTop = FRAME_BOTTOM - frameHeight(shape, FRAME_WIDTH);
    return [shape, { frameTop, splotch: { x: SPLOTCH[shape].x, y: frameTop - SPLOTCH[shape].above } }];
  }),
) as Record<FrameShape, { frameTop: number; splotch: { x: number; y: number } }>;

// The centers and tilts of the four piles in Figma (heart top left, party top right, star bottom left, skull bottom
// right).
const SPOTS: Record<Sticker, StackSpot> = {
  heart: { x: 66.5, y: 123.8, deg: -30, side: 'left' },
  party: { x: 312.5, y: 149.7, deg: 0, side: 'right' },
  star: { x: 67.5, y: 362.2, deg: -5.86, side: 'left' },
  skull: { x: 322.8, y: 405.8, deg: 28.41, side: 'right' },
};

const styles = stylex.create({
  root: {
    position: 'relative',
    width: '388px',
    height: '500px',
    flexShrink: 0,
  },
  sparkles: {
    position: 'absolute',
    left: '-2px',
    top: '97px',
    display: 'block',
    pointerEvents: 'none',
  },
  frame: {
    position: 'absolute',
    left: '49px',
  },
  splotch: {
    position: 'absolute',
    pointerEvents: 'none',
  },
  actions: {
    position: 'absolute',
    // Figma: the actions row is right-aligned with 48px padding; react is the only action, so it takes the end.
    right: '48px',
    top: '460px',
  },
});
