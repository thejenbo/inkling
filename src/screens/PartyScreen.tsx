import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { spacing } from 'themis-ds/tokens/spacing.stylex';

import { inkling } from '../tokens/inkling.stylex';

/**
 * The frame every party screen shares: cream page, the top bar pinned under the status bar, and the content
 * gathered at the bottom, within the safe areas. Phone-sized; wider screens get a centered phone-width column.
 */
export function PartyScreen({ top, children }: { top: ReactNode; children: ReactNode }) {
  return (
    <div {...stylex.props(styles.page)}>
      <main {...stylex.props(styles.column)}>
        <div {...stylex.props(styles.top)}>{top}</div>
        <div {...stylex.props(styles.bottom)}>{children}</div>
      </main>
    </div>
  );
}

const styles = stylex.create({
  page: {
    minHeight: '100dvh',
    backgroundColor: inkling.pageBackground,
  },
  column: {
    boxSizing: 'border-box',
    maxWidth: '430px',
    minHeight: '100dvh',
    marginInline: 'auto',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingInline: spacing.md,
    // Safe areas (handoff: Build notes). The home swipe triggers above the reported inset, hence the extra 10px.
    paddingTop: 'calc(env(safe-area-inset-top) + 8px)',
    paddingBottom: `max(${spacing.xl}, calc(env(safe-area-inset-bottom) + 10px))`,
  },
  top: { display: 'flex' },
  bottom: {
    display: 'flex',
    flexDirection: 'column',
  },
});
