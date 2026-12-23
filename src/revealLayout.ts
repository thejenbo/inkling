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
  /**
   * Hue peeking up from the bottom edge: Figma's 157, plus the 9px his head rises when a reaction lifts it (the Rive
   * file's tallest pose, 319 of its 874-tall artboard, drawn at 0.518).
   */
  hueHeight: 166,
  /** The gallery (the last slide) starts this far under the top bar. */
  galleryTop: 32,
  /** From the gallery's bottom to the dots. */
  galleryGap: 53,
  /** From the gallery's dot caption to the "continue the party" button, at least. */
  galleryButtonGap: 24,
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
 * How tall the gallery can be, on a stage whose "continue the party" button starts `buttonTop` down: room for the
 * dots and their caption under it, clear of the button.
 */
export function revealGalleryRoom(buttonTop: number): number {
  const r = REVEAL;
  return buttonTop - r.galleryButtonGap - r.dotsHeight - r.galleryGap - r.galleryTop;
}

/**
 * Where the dots go on the gallery: under a gallery this tall, but never above where the reveal slides (shrunk by
 * `scale`) put them, so on most phones they only move when the gallery has grown.
 */
export function revealGalleryDotsTop(scale: number, galleryHeight: number): number {
  return Math.max(revealDotsTop(scale), REVEAL.galleryTop + galleryHeight + REVEAL.galleryGap);
}
