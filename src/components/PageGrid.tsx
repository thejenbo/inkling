import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef } from 'react';
import { Radio, RadioGroup } from 'react-aria-components';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { color as primitive } from 'themis-ds/tokens/primitives.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import check from '../assets/doodles/check-page.svg';
import { pageThumbnail } from '../pages';
import type { Page, PageId } from '../party';

interface PageGridProps {
  pages: readonly Page[];
  selected: PageId | null;
  onSelect: (pageId: PageId) => void;
}

/**
 * Figma "Coloring Page Option List": the pages in the open category, two to a row, as a single-select radio group.
 * The chosen page gets a thick border and a check. Jenny's pages show their drawing (named by their title for screen
 * readers); a page without a thumbnail shows its title (Figma's cards are blank placeholders).
 */
export function PageGrid({ pages, selected, onSelect }: PageGridProps) {
  const selectedRef = useRef<HTMLLabelElement>(null);
  // "pick for me" can choose a page further down: bring it into view. Instant, so reduced motion needs no special case.
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  return (
    <RadioGroup
      aria-label="Coloring pages"
      value={selected}
      onChange={(id) => onSelect(id)}
      {...stylex.props(styles.grid)}
      data-testid="page-grid"
    >
      {pages.map((page) => {
        const thumbnail = pageThumbnail(page.id);
        return (
          <Radio
            key={page.id}
            value={page.id}
            ref={page.id === selected ? selectedRef : undefined}
            {...stylex.props(styles.option)}
            data-testid={`page-${page.id}`}
          >
            {({ isSelected, isFocusVisible }) => (
              <span {...stylex.props(styles.card, isSelected && styles.selected, isFocusVisible && styles.focusVisible)}>
                {thumbnail ? (
                  <>
                    <img src={thumbnail} alt="" loading="lazy" {...stylex.props(styles.picture)} />
                    <span {...stylex.props(styles.visuallyHidden)}>{page.title}</span>
                  </>
                ) : (
                  <span {...stylex.props(styles.title)}>{page.title}</span>
                )}
                {isSelected && <img src={check} alt="" width={26} height={24} {...stylex.props(styles.check)} />}
              </span>
            )}
          </Radio>
        );
      })}
    </RadioGroup>
  );
}

const ringOffset = spacing['3xs'];
const ringWidth = borderWidth.widthFocusRing;

const styles = stylex.create({
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: spacing.md,
  },
  option: {
    display: 'block',
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
  },
  card: {
    position: 'relative',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '199px',
    backgroundColor: color.background,
    borderStyle: 'solid',
    '--card-border': borderWidth.widthSm,
    borderWidth: 'var(--card-border)',
    borderColor: color.border,
    borderRadius: radius.radiusMd,
    isolation: 'isolate',
  },
  // Figma's selected card has a 4px border, thicker than Themis's widest border token (3px).
  selected: { '--card-border': '4px' },
  title: {
    fontFamily: fontTheme.familyBody,
    fontSize: font.sizeSm,
    lineHeight: font.lineHeightSm,
    color: color.text,
  },
  // The whole page, inside the card's border.
  picture: {
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    padding: spacing['2xs'],
    boxSizing: 'border-box',
  },
  visuallyHidden: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  },
  // Figma: 26 × 24, 16px from the right and bottom edges of the card.
  check: {
    position: 'absolute',
    right: '16px',
    bottom: '16px',
    display: 'block',
  },
  // Themis's focus ring, mirrored (see docs/themis-gaps.md: focusRing isn't exported).
  focusVisible: {
    outlineStyle: 'dashed',
    outlineWidth: ringWidth,
    outlineColor: primitive.grayscale1000,
    outlineOffset: ringOffset,
    '::before': {
      content: "''",
      position: 'absolute',
      zIndex: -1,
      inset: `calc(-1 * (${ringOffset} + ${ringWidth} + var(--card-border)))`,
      borderStyle: 'solid',
      borderWidth: ringWidth,
      borderColor: primitive.grayscale000,
      borderRadius: `calc(${radius.radiusMd} + ${ringOffset} + ${ringWidth})`,
      pointerEvents: 'none',
    },
  },
});
