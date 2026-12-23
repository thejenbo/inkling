/**
 * A coloring page's drawing: closed shapes ("regions") drawn in order, and optionally line art drawn over them (or, in
 * a stacked export, between them: see `order`). A tap fills the topmost shape under the finger. Line art over the
 * regions lets taps through to the shape beneath; in a stacked export, a tap on the line art does nothing, since the
 * shape beneath it is hidden.
 */
export interface PageArt {
  viewBox: string;
  regions: readonly Region[];
  /**
   * Line art drawn over the regions, as filled shapes (Jenny's pages). With it, regions have no outlines of their own:
   * the line art is the outline. Without it (the stand-ins), each region is outlined.
   */
  lines?: readonly string[];
  /**
   * For a stacked export, where each object is a black silhouette with its white areas on top of it: the order to
   * draw regions and line art in, one letter per shape (`r` the next region, `l` the next line art shape). Without
   * it, all the regions are drawn first, then all the line art over them.
   */
  order?: string;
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
