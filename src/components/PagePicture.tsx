import * as stylex from '@stylexjs/stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';

import type { Fill, RegionId } from '../party';
import type { PageArt } from '../pages/standIns';

interface PagePictureProps {
  pageId: string;
  art: PageArt;
  fills: Record<RegionId, Fill>;
  /** Read out for the picture, like "jenbo’s Fox page". */
  label: string;
}

/** A finished page, as colored: the coloring page's drawing without the tapping. Scales to its box, keeping 3:4. */
export function PagePicture({ pageId, art, fills, label }: PagePictureProps) {
  return (
    <svg viewBox={art.viewBox} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet" {...stylex.props(styles.svg)}>
      {art.regions.map((r) => {
        const id = `${pageId}-${r.id}`;
        const fill = fills[id];
        return (
          <path
            key={id}
            d={r.d}
            fillRule={r.evenOdd ? 'evenodd' : undefined}
            {...stylex.props(styles.region, r.edge && styles.edge)}
            style={{ fill: fill ? fill.color : undefined }}
          />
        );
      })}
    </svg>
  );
}

const styles = stylex.create({
  svg: {
    display: 'block',
    width: '100%',
    height: '100%',
  },
  // As on the coloring page.
  region: {
    fill: color.background,
    stroke: color.border,
    strokeWidth: 2.5,
    strokeLinejoin: 'round',
  },
  edge: { stroke: 'none' },
});
