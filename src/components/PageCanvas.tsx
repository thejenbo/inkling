import * as stylex from '@stylexjs/stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';

import type { Fill, RegionId } from '../party';
import type { PageArt } from '../pages/standIns';

interface PageCanvasProps {
  pageId: string;
  art: PageArt;
  fills: Record<RegionId, Fill>;
  title: string;
  /** A shape was tapped. */
  onTap: (regionId: RegionId) => void;
}

/**
 * The page being colored: line art whose closed shapes fill with the current color when tapped. The page is as wide
 * as the screen and scrolls if it's taller than the space for it.
 *
 * Shapes aren't reachable by keyboard or screen reader yet (logged in docs/discrepancies.md).
 */
export function PageCanvas({ pageId, art, fills, title, onTap }: PageCanvasProps) {
  return (
    <div {...stylex.props(styles.scroller)} data-testid="page-canvas">
      <svg viewBox={art.viewBox} role="img" aria-label={`${title} coloring page`} {...stylex.props(styles.svg)}>
        {art.regions.map((r) => {
          const id = `${pageId}-${r.id}`;
          const fill = fills[id];
          return (
            <path
              key={id}
              d={r.d}
              data-region={id}
              fillRule={r.evenOdd ? 'evenodd' : undefined}
              onClick={() => onTap(id)}
              {...stylex.props(styles.region, r.edge && styles.edge)}
              style={{ fill: fill ? fill.color : undefined }}
            />
          );
        })}
      </svg>
    </div>
  );
}

const styles = stylex.create({
  scroller: {
    flexGrow: 1,
    minHeight: 0,
    overflow: 'auto',
    backgroundColor: color.background,
    // Clear the top bar, and the recent colors and undo buttons, so the whole page can be scrolled into view.
    paddingTop: 'calc(env(safe-area-inset-top) + 56px)',
    paddingBottom: '87px',
    // Taps fill; the browser shouldn't zoom on double tap or flash a highlight.
    touchAction: 'pan-x pan-y',
    WebkitTapHighlightColor: 'transparent',
  },
  svg: {
    display: 'block',
    width: '100%',
    height: 'auto',
  },
  region: {
    fill: color.background,
    stroke: color.border,
    strokeWidth: 2.5,
    strokeLinejoin: 'round',
    cursor: 'pointer',
  },
  edge: { stroke: 'none' },
});
