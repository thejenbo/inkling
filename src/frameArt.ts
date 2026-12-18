/**
 * Reads a result frame drawing (Jenny's SVG export: one filled black path) for laying a page underneath it. Of the
 * path's outlines that surround the middle, the largest is the frame's outer edge and the smallest is the opening.
 * (Between them may be the inner sides of the lines, or not: in a mitered frame, the corner lines split that band.)
 *
 * From those comes what's needed to tuck the page behind the frame: a white fill over the whole frame but the opening,
 * so nothing of the page shows outside the opening, and a box to lay the page in, a little bigger than the opening.
 */

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FrameArt {
  /** The export's width, which the drawing is sized against. */
  canvasWidth: number;
  /** The drawing's bounds, as a viewBox (an export's blank margins are left out). */
  viewBox: Box;
  /** The frame's lines. */
  lines: string;
  /** What to fill white (draw with the even-odd rule): the frame's outer edge, with the opening cut out. */
  band: string;
  /** Where the page goes: the page's shape, covering the opening and running a little under the frame around it. */
  pageBox: Box;
}

/** A path outline's bounds, from all its points (control points included, so a little generous at curves). */
function bounds(d: string): Box {
  const numbers = d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi)?.map(Number) ?? [];
  const xs = numbers.filter((_, i) => i % 2 === 0);
  const ys = numbers.filter((_, i) => i % 2 === 1);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

const contains = (b: Box, x: number, y: number) => x > b.x && x < b.x + b.width && y > b.y && y < b.y + b.height;

/** How far the page runs past the opening, under the frame, in the drawing's px. */
const BLEED = 3;

/** The smallest box of `aspect` (width ÷ height) that covers `b`, centered on it, grown by `BLEED` all round. */
function coverBox(b: Box, aspect: number): Box {
  const width = Math.max(b.width, b.height * aspect) + 2 * BLEED;
  const height = width / aspect;
  return { x: b.x + b.width / 2 - width / 2, y: b.y + b.height / 2 - height / 2, width, height };
}

/** `pageAspect` is the pages' width ÷ height (all of them are 3:4). */
export function readFrame(svg: string, pageAspect = 3 / 4): FrameArt {
  // The frame is the export's longest path (the others are clipping rectangles).
  const paths = [...svg.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)].map((m) => m[1]!);
  const lines = paths.reduce((a, b) => (b.length > a.length ? b : a), '');
  if (/[^MLCZ\d\s.,-]/.test(lines.replace(/e-?\d/gi, ''))) {
    throw new Error('Frame paths must use absolute M, L, C and Z commands only');
  }
  const outlines = lines
    .split(/(?=M)/)
    .filter((d) => d.trim())
    .map((d) => ({ d, box: bounds(d) }));
  const all = bounds(lines);
  const middle = { x: all.x + all.width / 2, y: all.y + all.height / 2 };
  const around = outlines
    .filter((o) => contains(o.box, middle.x, middle.y))
    .sort((a, b) => b.box.width * b.box.height - a.box.width * a.box.height);
  if (around.length < 2) throw new Error(`Expected outlines around the frame's middle, found ${around.length}`);
  const outerEdge = around[0]!;
  const opening = around[around.length - 1]!;
  const canvasWidth = Number(svg.match(/<svg[^>]*\bviewBox="[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)/)?.[1] ?? all.width);
  return {
    canvasWidth,
    viewBox: all,
    lines,
    band: `${outerEdge.d} ${opening.d}`,
    pageBox: coverBox(opening.box, pageAspect),
  };
}
