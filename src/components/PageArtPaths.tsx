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
 * over them. The coloring page and the finished-page picture both draw with it.
 */
export function PageArtPaths({ pageId, art, fills, onTap }: PageArtPathsProps) {
  const lined = art.lines !== undefined;
  return (
    <>
      {art.regions.map((r) => {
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
              lined ? styles.underLines : styles.outlined,
              !lined && r.edge && styles.edge,
              onTap !== undefined && styles.tappable,
            )}
            // Under line art, a shape's thin edge is its own color, closing hairline gaps between neighbors.
            style={fill ? { fill, ...(lined && { stroke: fill }) } : undefined}
          />
        );
      })}
      {art.lines?.map((d, i) => <path key={`line-${i}`} d={d} {...stylex.props(styles.line)} />)}
    </>
  );
}

const styles = stylex.create({
  // The stand-ins: each shape outlined.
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
  line: {
    fill: color.border,
    pointerEvents: 'none',
  },
  tappable: { cursor: 'pointer' },
});
