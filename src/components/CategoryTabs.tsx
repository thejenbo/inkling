import * as stylex from '@stylexjs/stylex';
import { ToggleButton } from 'themis-ds';
import { spacing } from 'themis-ds/tokens/spacing.stylex';

import type { CategoryTab } from '../party';

const TABS: readonly { id: CategoryTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'animals', label: 'Animals' },
  { id: 'food', label: 'Food' },
  { id: 'plants', label: 'Plants' },
  { id: 'patterns', label: 'Patterns' },
];

/**
 * Figma "Category Toggles": Themis ToggleButtons, one on at a time. The row scrolls sideways when it doesn't fit, as
 * in Figma, where "Patterns" runs off the edge.
 */
export function CategoryTabs({ value, onChange }: { value: CategoryTab; onChange: (tab: CategoryTab) => void }) {
  return (
    <div role="group" aria-label="Page categories" {...stylex.props(styles.row)}>
      {TABS.map((tab) => (
        <ToggleButton
          key={tab.id}
          isSelected={value === tab.id}
          isDeselectable={false}
          onChange={(on) => on && onChange(tab.id)}
          xstyle={styles.tab}
          data-testid={`tab-${tab.id}`}
        >
          {tab.label}
        </ToggleButton>
      ))}
    </div>
  );
}

const styles = stylex.create({
  row: {
    display: 'flex',
    flexShrink: 0,
    gap: spacing.xs,
    overflowX: 'auto',
    scrollbarWidth: 'none',
    // Run to the screen edge, so the last tab is visibly cut off and the row reads as scrollable.
    marginInlineEnd: `calc(-1 * ${spacing.md})`,
    paddingInlineEnd: spacing.md,
    // Room for the focus ring, which the scrolling box would otherwise clip.
    paddingBlock: spacing['2xs'],
    marginBlock: `calc(-1 * ${spacing['2xs']})`,
    paddingInlineStart: spacing['2xs'],
    marginInlineStart: `calc(-1 * ${spacing['2xs']})`,
  },
  tab: { flexShrink: 0 },
});
