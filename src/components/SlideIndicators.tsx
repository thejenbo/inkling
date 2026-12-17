import * as stylex from '@stylexjs/stylex';
import { Button as AriaButton } from 'react-aria-components';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import { IdentityScope } from './IdentityScope';

export interface Slide {
  /** Read out for the dot, like "jenbo’s page". */
  label: string;
  /** The current dot's fill: the page owner's color, or the viewer's own on the gallery. */
  color: string;
}

interface SlideIndicatorsProps {
  slides: readonly Slide[];
  current: number;
  onSelect: (index: number) => void;
  /** Under the dots: "swipe to view more", or "that’s everyone!" on the last slide. */
  caption: string;
}

/**
 * Figma "Slideshow Controls": a dot per slide, the current one a pill in its color, and a caption. Each dot is also a
 * button that goes to its slide, for anyone who doesn't swipe.
 */
export function SlideIndicators({ slides, current, onSelect, caption }: SlideIndicatorsProps) {
  return (
    <div {...stylex.props(styles.root)}>
      <div {...stylex.props(styles.dots)} role="group" aria-label="Pages">
        {slides.map((s, i) => {
          const isCurrent = i === current;
          return (
            <AriaButton
              key={i}
              aria-label={s.label}
              aria-current={isCurrent ? 'true' : undefined}
              onPress={() => onSelect(i)}
              data-testid={`slide-dot-${i}`}
              {...stylex.props(styles.hit)}
            >
              <IdentityScope color={isCurrent ? s.color : null}>
                <span {...stylex.props(styles.dot, isCurrent && styles.current)} />
              </IdentityScope>
            </AriaButton>
          );
        })}
      </div>
      <p {...stylex.props(styles.caption)} aria-live="polite">
        {caption}
      </p>
    </div>
  );
}

const styles = stylex.create({
  root: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: spacing['2xs'],
  },
  dots: {
    display: 'flex',
    alignItems: 'center',
    // Figma: 16px between dots. The 8px around each dot below makes the taps 36px tall without moving them.
    gap: 0,
    marginBlock: '-8px',
  },
  hit: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '8px',
    borderWidth: 0,
    backgroundColor: 'transparent',
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    outline: 'none',
    borderRadius: radius.radiusFull,
    ':focus-visible': {
      outlineStyle: 'solid',
      outlineWidth: borderWidth.widthFocusRing,
      outlineColor: color.border,
    },
  },
  dot: {
    display: 'block',
    width: '20px',
    height: '20px',
    boxSizing: 'border-box',
    borderWidth: borderWidth.widthSm,
    borderStyle: 'solid',
    borderColor: color.border,
    borderRadius: radius.radiusFull,
    transitionProperty: {
      default: 'width',
      '@media (prefers-reduced-motion: reduce)': 'none',
    },
    transitionDuration: '200ms',
  },
  current: {
    width: '56px',
    backgroundColor: color.background,
  },
  caption: {
    margin: 0,
    fontFamily: fontTheme.familyBody,
    fontWeight: font.weightRegular,
    fontSize: font.sizeCaption,
    lineHeight: font.lineHeightCaption,
    color: color.text,
  },
});
