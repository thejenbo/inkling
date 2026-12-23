/** The gallery's masonry: two columns of framed pages, each page dropping into whichever column is shorter. */
export const GALLERY = {
  /** Clear of the screen's edges on each side. */
  sidePadding: 24,
  /** It grows with the screen up to a wide phone's: the app's 430px column, less the padding. */
  maxWidth: 382,
  /** Between the two columns. */
  columnGap: 16,
  /** Between two frames in a column. */
  rowGap: 16,
  /** The right column starts this much lower, so the two never line up into rows. */
  stagger: 24,
} as const;

export interface GalleryTile {
  x: number;
  y: number;
  /** The frame's slot width: the column's. */
  width: number;
}

export interface GalleryLayout {
  width: number;
  height: number;
  /** Where each page goes, in the order given. */
  tiles: GalleryTile[];
}

/** How tall page `index`'s frame is in a column this wide. */
export type TileHeight = (index: number, columnWidth: number) => number;

/**
 * Places `count` pages, in order, `width` across: each in the shorter column (the left one on a tie, so the first
 * page is top left). Kept in reading order, so keyboards and screen readers go through them first to last.
 */
export function galleryLayout(count: number, width: number, heightOf: TileHeight): GalleryLayout {
  const g = GALLERY;
  const column = (width - g.columnGap) / 2;
  const bottoms = [0, g.stagger];
  const used = [false, false];
  const tiles: GalleryTile[] = [];
  for (let i = 0; i < count; i++) {
    const c = bottoms[1]! < bottoms[0]! ? 1 : 0;
    const y = bottoms[c]! + (used[c] ? g.rowGap : 0);
    tiles.push({ x: c * (column + g.columnGap), y, width: column });
    bottoms[c] = y + heightOf(i, column);
    used[c] = true;
  }
  // An empty right column doesn't hold the gallery open with its stagger.
  const height = Math.max(bottoms[0]!, used[1] ? bottoms[1]! : 0);
  return { width, height, tiles };
}

/**
 * The gallery on a screen `screenWidth` across with `room` px of height for it: the screen less its side padding, up
 * to the cap, narrowed only as far as it takes to fit the height.
 */
export function fitGallery(count: number, screenWidth: number, room: number, heightOf: TileHeight): GalleryLayout {
  const widest = Math.min(GALLERY.maxWidth, screenWidth - 2 * GALLERY.sidePadding);
  const full = galleryLayout(count, widest, heightOf);
  if (full.height <= room) return full;
  // Taller the wider it is: narrow it until it fits.
  let lo: number = GALLERY.columnGap;
  let hi = widest;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (galleryLayout(count, mid, heightOf).height <= room) lo = mid;
    else hi = mid;
  }
  return galleryLayout(count, lo, heightOf);
}
