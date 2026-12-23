import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';

import type { GalleryLayout, TileHeight } from '../galleryLayout';
import { type FrameShape, frameHeight, ResultFrame } from './ResultFrame';

export interface GalleryPage {
  id: string;
  shape: FrameShape;
  /** Read out, like "jenbo’s page". */
  label: string;
  page: ReactNode;
}

interface GalleryProps {
  pages: readonly GalleryPage[];
  /** Where each page goes: `fitGallery`, laid out for these pages in this order. */
  layout: GalleryLayout;
  /** A page was tapped: show it on its own slide. */
  onOpen: (index: number) => void;
}

/**
 * Figma "Gallery": everyone's framed pages together, staggered in two columns, with no names, counts or anything
 * ranked (spec: Reveal: reactions, no awards). Tapping a page goes back to its slide.
 */
export function Gallery({ pages, layout, onOpen }: GalleryProps) {
  return (
    <div {...stylex.props(styles.root)} style={{ width: layout.width, height: layout.height }} data-testid="gallery">
      {pages.map((p, i) => {
        const tile = layout.tiles[i];
        if (!tile) return null;
        return (
          <AriaButton
            key={p.id}
            aria-label={`See ${p.label}`}
            onPress={() => onOpen(i)}
            {...stylex.props(styles.cell)}
            style={{ left: tile.x, top: tile.y }}
          >
            <ResultFrame shape={p.shape} width={tile.width}>
              {p.page}
            </ResultFrame>
          </AriaButton>
        );
      })}
    </div>
  );
}

/** How tall each page's frame is in a column: for `fitGallery`. */
export const galleryTileHeight =
  (pages: readonly Pick<GalleryPage, 'shape'>[]): TileHeight =>
  (i, width) =>
    frameHeight(pages[i]!.shape, width);

const styles = stylex.create({
  root: {
    position: 'relative',
    flexShrink: 0,
  },
  cell: {
    position: 'absolute',
    display: 'flex',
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
