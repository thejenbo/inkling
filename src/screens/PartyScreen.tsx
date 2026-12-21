import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { spacing } from 'themis-ds/tokens/spacing.stylex';

import { inkling } from '../tokens/inkling.stylex';

/**
 * The frame every party screen shares: cream page, the top bar pinned under the status bar, and the content
 * gathered at the bottom, within the safe areas. Phone-sized; wider screens get a centered phone-width column.
 */
export function PartyScreen({
  top,
  layout = 'bottom',
  children,
}: {
  top: ReactNode;
  /**
   * `bottom`: content gathered at the bottom (setup, lobby). `fill`: content fills the space under the top bar and the
   * page never scrolls as a whole, so a part of it can scroll on its own (page picking).
   * @default 'bottom'
   */
  layout?: 'bottom' | 'fill';
  children: ReactNode;
}) {
  const fill = layout === 'fill';
  return (
    <div {...stylex.props(styles.page)}>
      <main {...stylex.props(styles.column, fill && styles.columnFill)}>
        <div {...stylex.props(styles.top)}>{top}</div>
        <div {...stylex.props(styles.bottom, fill && styles.fill)}>{children}</div>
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
    // Tighter on short screens (SHORT_SCREEN in src/hooks/useMediaQuery.ts), so setup fits without scrolling.
    gap: { default: spacing.md, '@media (max-height: 800px)': spacing.sm },
    paddingInline: spacing.md,
    // Safe areas (handoff: Build notes). The home swipe triggers above the reported inset, hence the extra 10px.
    paddingTop: 'calc(env(safe-area-inset-top) + 8px)',
    paddingBottom: {
      default: `max(${spacing.xl}, calc(env(safe-area-inset-bottom) + 10px))`,
      '@media (max-height: 800px)': `max(${spacing.sm}, calc(env(safe-area-inset-bottom) + 10px))`,
    },
  },
  columnFill: {
    height: '100dvh',
    justifyContent: 'flex-start',
    // Figma: the picker's banner sits 16px under the top bar, like a toast.
    gap: spacing.sm,
  },
  top: { display: 'flex' },
  bottom: {
    display: 'flex',
    flexDirection: 'column',
  },
  fill: {
    flexGrow: 1,
    minHeight: 0,
  },
});
