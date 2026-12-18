/**
 * A coloring page's drawing: closed shapes ("regions") drawn in order, and optionally line art drawn over them. A tap
 * fills the topmost shape under the finger; the line art never takes taps.
 */
export interface PageArt {
  viewBox: string;
  regions: readonly Region[];
  /**
   * Line art drawn over the regions, as filled shapes (Jenny's pages). With it, regions have no outlines of their own:
   * the line art is the outline. Without it (the stand-ins), each region is outlined.
   */
  lines?: readonly string[];
}

export interface Region {
  /** Unique within the page; the full region id is `${pageId}-${id}`. */
  id: string;
  d: string;
  /** For shapes with holes (a donut's ring). */
  evenOdd?: boolean;
  /** A shape that runs to the page's edges (the background, the sky): no outline, which would only frame the page. */
  edge?: boolean;
}
