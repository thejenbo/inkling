import type { Size } from './panZoom';

/** Figma's reveal slide box and the pieces stacked with it, at full size (an 852-tall screen). */
export const REVEAL = {
  slideWidth: 388,
  slideHeight: 500,
  /** The slide starts this far under the top bar. */
  slideTop: 16,
  /** From the slide's bottom to the dots. */
  dotsGap: 24,
  /** The dots and their caption. */
  dotsHeight: 40,
  /** Between the caption and the top of Hue, at least. */
  hueGap: 8,
  /** Hue peeking up from the bottom edge. */
  hueHeight: 157,
  /** The gallery (the last slide) starts this far under the top bar. */
  galleryTop: 32,
  /** The gallery's two rows of frames. */
  galleryHeight: 455,
  /** From the gallery's bottom to the dots. */
  galleryGap: 53,
} as const;

/** Never shrink past this, however short the screen: below it the page is too small to enjoy. */
export const MIN_REVEAL_SCALE = 0.5;

/**
 * How much to shrink a reveal slide and Hue so that, on a stage of this size (the space under the top bar), the
 * slide, the dots and Hue stack without overlapping. Figma's sizes on a tall enough screen (1); smaller on shorter
 * or narrower ones, like a phone browser with its bars showing. The dots keep their size.
 */
export function revealScale(stage: Size): number {
  const r = REVEAL;
  const fixed = r.slideTop + r.dotsGap + r.dotsHeight + r.hueGap;
  const byHeight = (stage.height - fixed) / (r.slideHeight + r.hueHeight);
  const byWidth = stage.width / r.slideWidth;
  return Math.max(MIN_REVEAL_SCALE, Math.min(1, byHeight, byWidth));
}

/** Where the dots go on the stage, under a slide shrunk by `scale`. */
export function revealDotsTop(scale: number): number {
  return REVEAL.slideTop + REVEAL.slideHeight * scale + REVEAL.dotsGap;
}

/**
 * How much to shrink the gallery so it ends above the dots, which stay put across all the slides (they're shared),
 * so they sit wherever the reveal slides' `scale` put them.
 */
export function revealGalleryScale(scale: number): number {
  const room = revealDotsTop(scale) - REVEAL.galleryGap - REVEAL.galleryTop;
  return Math.min(1, room / REVEAL.galleryHeight);
}
