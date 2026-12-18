import * as stylex from '@stylexjs/stylex';
import { useMemo, useRef } from 'react';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';

import { usePanZoom } from '../hooks/usePanZoom';
import { inkling } from '../tokens/inkling.stylex';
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
 * The page being colored: line art whose closed shapes fill with the current color when tapped. It fills its
 * container (the bars and buttons float over it, as in Figma) and starts out covering it, centered. Drag to pan and
 * pinch to zoom: in up to 4×, out until the whole page fits between the bars. Zoomed out, it sits on the cream
 * background with a black border just outside its edge (never over the artwork), the same thickness at any zoom.
 *
 * Fills its positioned parent. Shapes aren't reachable by keyboard or screen reader yet (logged in
 * docs/discrepancies.md).
 */
export function PageCanvas({ pageId, art, fills, title, onTap }: PageCanvasProps) {
  const frame = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const clear = useRef<HTMLDivElement>(null);
  const size = useMemo(() => {
    const [, , width = 1, height = 1] = art.viewBox.split(/[\s,]+/).map(Number);
    return { width, height };
  }, [art.viewBox]);
  const { base, onClickCapture } = usePanZoom(size, { frame, content, clear });

  return (
    <div ref={frame} {...stylex.props(styles.frame)} onClickCapture={onClickCapture} data-testid="page-canvas">
      <div ref={clear} {...stylex.props(styles.clear)} aria-hidden="true" />
      <div ref={content} {...stylex.props(styles.content, !base && styles.unmeasured)}>
        <svg
          viewBox={art.viewBox}
          role="img"
          aria-label={`${title} coloring page`}
          width={base?.width}
          height={base?.height}
          {...stylex.props(styles.svg)}
        >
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
    </div>
  );
}

const styles = stylex.create({
  frame: {
    position: 'absolute',
    inset: 0,
    overflow: 'hidden',
    // Around the page when it's zoomed out.
    backgroundColor: inkling.pageBackground,
    // The page handles its own panning and pinching; the browser shouldn't scroll, zoom or flash a highlight.
    touchAction: 'none',
    overscrollBehavior: 'none',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    WebkitTapHighlightColor: 'transparent',
  },
  // The band the top bar, and the recent colors and undo buttons, leave clear: zoomed all the way out, the page fits.
  clear: {
    position: 'absolute',
    insetInline: 0,
    top: 'calc(env(safe-area-inset-top) + 56px)',
    bottom: '87px',
    pointerEvents: 'none',
    visibility: 'hidden',
  },
  content: {
    position: 'absolute',
    top: 0,
    left: 0,
    transformOrigin: '0 0',
    backgroundColor: color.background,
    // The page's edge, outside the artwork. The page is scaled, so the width is divided by the zoom to stay the same.
    outlineStyle: 'solid',
    outlineColor: color.border,
    outlineWidth: `calc(${borderWidth.widthMd} / var(--zoom, 1))`,
  },
  unmeasured: { visibility: 'hidden' },
  svg: {
    display: 'block',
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
