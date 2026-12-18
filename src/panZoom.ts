/**
 * The math for panning and zooming the coloring page. The page is drawn at `base` size, then moved by (`x`, `y`) and
 * scaled by `z` from its top-left corner. Everything is in CSS pixels, relative to the frame's top-left.
 */

export interface Size {
  width: number;
  height: number;
}

/** Where the page is shown. `clearTop` and `clearBottom` bound the band the bars and buttons don't cover. */
export interface Frame extends Size {
  clearTop: number;
  clearBottom: number;
}

export interface View {
  x: number;
  y: number;
  z: number;
}

/**
 * How far in a page can zoom, as a multiple of its size when it first fills the frame. Jenny's pages have many small
 * areas: a tenth of them are under 4px across at the start, and 10× makes them about fingertip size.
 */
export const MAX_ZOOM = 10;

/** How far in a double-tap zooms, on the same scale. */
export const DOUBLE_TAP_ZOOM = 2.5;

/** The page's size when it covers the frame: as small as it can be with no gaps (Figma: the page runs under the bars). */
export function coverSize(frame: Size, art: Size): Size {
  const scale = Math.max(frame.width / art.width, frame.height / art.height);
  return { width: art.width * scale, height: art.height * scale };
}

/** Room left around the whole page when zoomed all the way out. */
export const ZOOMED_OUT_MARGIN = 16;

/**
 * The smallest zoom shows the whole page between the bars, with `ZOOMED_OUT_MARGIN` around it; the largest is
 * `MAX_ZOOM`.
 */
export function zoomLimits(frame: Frame, base: Size): { min: number; max: number } {
  const min = Math.min(
    1,
    (frame.width - 2 * ZOOMED_OUT_MARGIN) / base.width,
    (frame.clearBottom - frame.clearTop - 2 * ZOOMED_OUT_MARGIN) / base.height,
  );
  return { min, max: MAX_ZOOM };
}

/**
 * Keep a page from being lost: bigger than the frame (`span` long), its edges can't come inside the frame's, so it
 * always fills it; smaller, it can move about but can't leave the frame.
 */
function clampAxis(position: number, size: number, span: number): number {
  return Math.min(Math.max(0, span - size), Math.max(Math.min(0, span - size), position));
}

export function clampView(view: View, frame: Frame, base: Size): View {
  const { min, max } = zoomLimits(frame, base);
  const z = Math.min(max, Math.max(min, view.z));
  return { x: clampAxis(view.x, base.width * z, frame.width), y: clampAxis(view.y, base.height * z, frame.height), z };
}

/** The page centered, covering the frame. */
export function initialView(frame: Frame, base: Size): View {
  return clampView({ x: (frame.width - base.width) / 2, y: (frame.height - base.height) / 2, z: 1 }, frame, base);
}

/** Zoom by `factor`, keeping the point at (`px`, `py`) where it is. */
export function zoomAt(view: View, factor: number, px: number, py: number, frame: Frame, base: Size): View {
  const { min, max } = zoomLimits(frame, base);
  const z = Math.min(max, Math.max(min, view.z * factor));
  const actual = z / view.z;
  return clampView({ x: px - (px - view.x) * actual, y: py - (py - view.y) * actual, z }, frame, base);
}

export function panBy(view: View, dx: number, dy: number, frame: Frame, base: Size): View {
  return clampView({ ...view, x: view.x + dx, y: view.y + dy }, frame, base);
}

/** A double-tap at (`px`, `py`): from the starting zoom, zoom in on that spot; zoomed in or out, go back to the start. */
export function doubleTapView(view: View, px: number, py: number, frame: Frame, base: Size): View {
  if (Math.abs(view.z - 1) < 0.05) return zoomAt(view, DOUBLE_TAP_ZOOM / view.z, px, py, frame, base);
  return initialView(frame, base);
}

/** Part of the way from one view to another, for animating between them (`t` from 0 to 1). */
export function between(from: View, to: View, t: number): View {
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z: from.z + (to.z - from.z) * t };
}
