import * as stylex from '@stylexjs/stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';

import type { PageArt } from '../pages';
import type { Fill, RegionId } from '../party';

interface PageArtPathsProps {
  pageId: string;
  art: PageArt;
  fills: Record<RegionId, Fill>;
  /** A shape was tapped. Without it, the drawing is a picture only. */
  onTap?: (regionId: RegionId) => void;
}

/**
 * A page's drawing, as colored, for inside an `<svg>` with the art's viewBox: its shapes, filled, then its line art
 * over them (or, for a stacked export, the two interleaved in the export's order). The coloring page and the
 * finished-page picture both draw with it.
 */
export function PageArtPaths({ pageId, art, fills, onTap }: PageArtPathsProps) {
  const lined = art.lines !== undefined;
  const stacked = art.order !== undefined;
  const regions = art.regions.map((r) => {
    const id = `${pageId}-${r.id}`;
    const fill = fills[id]?.color;
    return (
      <path
        key={id}
        d={r.d}
        data-region={onTap ? id : undefined}
        fillRule={r.evenOdd ? 'evenodd' : undefined}
        onClick={onTap && (() => onTap(id))}
        {...stylex.props(
          stacked ? styles.stacked : lined ? styles.underLines : styles.outlined,
          !lined && r.edge && styles.edge,
          onTap !== undefined && styles.tappable,
        )}
        // Under line art, a shape's thin edge is its own color, closing hairline gaps between neighbors. A stacked
        // export has no such gaps (each shape sits on its outline), so its shapes get no edge.
        style={fill ? { fill, ...(lined && !stacked && { stroke: fill }) } : undefined}
      />
    );
  });
  const lines = (art.lines ?? []).map((d, i) => (
    <path key={`line-${i}`} d={d} {...stylex.props(styles.line, stacked && styles.lineStacked)} />
  ));
  if (!stacked) {
    return (
      <>
        {regions}
        {lines}
      </>
    );
  }
  // A stacked export: regions and line art interleaved, in the export's order.
  let region = 0;
  let line = 0;
  return <>{Array.from(art.order ?? '', (kind) => (kind === 'r' ? regions[region++] : lines[line++]))}</>;
}

const styles = stylex.create({
  // Art without line art: each shape outlined.
  outlined: {
    fill: color.background,
    stroke: color.border,
    strokeWidth: 2.5,
    strokeLinejoin: 'round',
  },
  edge: { stroke: 'none' },
  // Jenny's pages: the line art is the outline.
  underLines: {
    fill: color.background,
    stroke: color.background,
    strokeWidth: 1,
    strokeLinejoin: 'round',
  },
  // A stacked export: each shape sits on a black silhouette, which is its outline.
  stacked: { fill: color.background },
  line: {
    fill: color.border,
    pointerEvents: 'none',
  },
  // In a stacked export, a tap on the line art would reach a shape hidden under the silhouette (often the
  // background), so the line art takes the tap and nothing happens.
  lineStacked: { pointerEvents: 'auto' },
  tappable: { cursor: 'pointer' },
});
