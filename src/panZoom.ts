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

/** How far in a page can zoom, as a multiple of its size when it first fills the frame. */
export const MAX_ZOOM = 4;

/** The page's size when it covers the frame: as small as it can be with no gaps (Figma: the page runs under the bars). */
export function coverSize(frame: Size, art: Size): Size {
  const scale = Math.max(frame.width / art.width, frame.height / art.height);
  return { width: art.width * scale, height: art.height * scale };
}

/** The smallest zoom shows the whole page between the bars; the largest is `MAX_ZOOM`. */
export function zoomLimits(frame: Frame, base: Size): { min: number; max: number } {
  const min = Math.min(1, frame.width / base.width, (frame.clearBottom - frame.clearTop) / base.height);
  return { min, max: MAX_ZOOM };
}

/** Keep a page's edges from coming inside `start` and `end`, or center it if it's smaller than the space between. */
function clampAxis(position: number, size: number, start: number, end: number): number {
  const lowest = end - size;
  if (lowest > start) return start + (end - start - size) / 2;
  return Math.min(start, Math.max(lowest, position));
}

export function clampView(view: View, frame: Frame, base: Size): View {
  const { min, max } = zoomLimits(frame, base);
  const z = Math.min(max, Math.max(min, view.z));
  const width = base.width * z;
  const height = base.height * z;
  return {
    // Across, no gaps beside the page.
    x: clampAxis(view.x, width, 0, frame.width),
    // Down, it can be pulled clear of the bars, so every part can be seen unobstructed, but no further.
    y: clampAxis(view.y, height, frame.clearTop, frame.clearBottom),
    z,
  };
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
