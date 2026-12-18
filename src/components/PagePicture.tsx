import * as stylex from '@stylexjs/stylex';

import type { PageArt } from '../pages';
import type { Fill, RegionId } from '../party';
import { PageArtPaths } from './PageArtPaths';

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
      <PageArtPaths pageId={pageId} art={art} fills={fills} />
    </svg>
  );
}

const styles = stylex.create({
  svg: {
    display: 'block',
    width: '100%',
    height: '100%',
  },
});
