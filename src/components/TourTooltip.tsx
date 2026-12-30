import * as stylex from '@stylexjs/stylex';
import type { ReactNode, RefObject } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Button, DismissableTooltip, type TooltipPlacement } from 'themis-ds';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { color as primitive } from 'themis-ds/tokens/primitives.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import { identityColor } from '../identity';
import { IdentityScope } from './IdentityScope';

interface TourTooltipProps {
  targetRef: RefObject<Element | null>;
  placement: TooltipPlacement;
  title: string;
  /** Shows the "try it" tag: the tip is something to do, not just look at. */
  tryIt?: boolean;
  /** "1 of 7". Left out for the "No problem!" tip. */
  step?: { index: number; count: number };
  children: ReactNode;
  /** Under the text: "Whoops, not yet!" on the crew tip. */
  caption?: ReactNode;
  /** Escape (and, if `dismissable`, its × or a tap outside it): skip the tour, or close the tip. */
  onDismiss: () => void;
  /**
   * Themis's × in the top-right corner, and close on a tap outside the tip. For the "No problem!" tip, which has no
   * buttons of its own (Jenny, 2026-12-21); the tour's steps close with their buttons instead.
   * @default false
   */
  dismissable?: boolean;
  onSkip?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  nextLabel?: string;
}

/**
 * Figma "TooltipMutation": a tour tip. A Themis DismissableTooltip (without its close button unless `dismissable`),
 * with Inkling's title row ("try it" tag, step count) and footer ("Skip tour", Prev, Next).
 */
export function TourTooltip({
  targetRef,
  placement,
  title,
  tryIt = false,
  step,
  children,
  caption,
  onDismiss,
  dismissable = false,
  onSkip,
  onPrev,
  onNext,
  nextLabel = 'Next',
}: TourTooltipProps) {
  const footer = onSkip || onPrev || onNext;
  return (
    <DismissableTooltip
      triggerRef={targetRef}
      isOpen
      onOpenChange={(open) => !open && onDismiss()}
      placement={placement}
      showCloseButton={dismissable}
      closeOnInteractOutside={dismissable}
      xstyle={styles.box}
      title={
        <span {...stylex.props(styles.titleRow)}>
          <span {...stylex.props(styles.titleStart)}>
            {title}
            {tryIt && (
              <IdentityScope color={identityColor('red')}>
                <span {...stylex.props(styles.tag)}>try it</span>
              </IdentityScope>
            )}
          </span>
          {step && <span {...stylex.props(styles.step)}>{`${step.index} of ${step.count}`}</span>}
        </span>
      }
    >
      <div {...stylex.props(styles.body)}>
        <p {...stylex.props(styles.text)}>{children}</p>
        {caption && (
          <p {...stylex.props(styles.caption)} role="status">
            {caption}
          </p>
        )}
        {footer && (
          <div {...stylex.props(styles.footer)}>
            {onSkip ? (
              <AriaButton onPress={onSkip} {...stylex.props(styles.skip)} data-testid="tour-skip">
                Skip tour
              </AriaButton>
            ) : (
              <span />
            )}
            <span {...stylex.props(styles.buttons)}>
              {onPrev && (
                <Button size="micro" variant="outline" onPress={onPrev} data-testid="tour-prev">
                  Prev
                </Button>
              )}
              {onNext && (
                <Button size="micro" onPress={onNext} data-testid="tour-next">
                  {nextLabel}
                </Button>
              )}
            </span>
          </div>
        )}
      </div>
    </DismissableTooltip>
  );
}

const styles = stylex.create({
  // Figma: 300px wide (Themis allows up to 320px).
  box: { width: '300px', boxSizing: 'border-box' },
  titleRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  titleStart: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: spacing['2xs'],
  },
  // Figma "Superlatives" pill: an identity color fill with a thin border, the heading font at 11px.
  tag: {
    paddingInline: spacing['2xs'],
    paddingBlock: spacing['3xs'],
    borderStyle: 'solid',
    borderWidth: borderWidth.widthXs,
    borderColor: color.border,
    borderRadius: radius.radiusFull,
    // The identity red, through IdentityScope.
    backgroundColor: color.background,
    color: color.text,
    fontFamily: fontTheme.familyHeading,
    fontWeight: font.weightSemibold,
    fontSize: '11px',
    lineHeight: 'normal',
    // A thin white outline on the letters, like the sticker name tags and avatar initials (Jenny, 2026-12-30). Drawn
    // under the letters, so 3px shows as 1.5px outside them.
    WebkitTextStrokeWidth: '3px',
    WebkitTextStrokeColor: primitive.grayscale000,
    paintOrder: 'stroke fill',
  },
  step: {
    fontWeight: font.weightRegular,
    fontSize: font.sizeCaption,
    lineHeight: font.lineHeightCaption,
  },
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.sm,
  },
  text: { margin: 0 },
  caption: {
    margin: 0,
    marginTop: `calc(-1 * ${spacing.xs})`,
    fontSize: font.sizeCaption,
    lineHeight: font.lineHeightCaption,
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  buttons: {
    display: 'flex',
    gap: spacing.xs,
  },
  // Figma: an underlined 12px "Skip tour", with a 44px-tall touch area.
  skip: {
    minHeight: '44px',
    marginBlock: '-10px',
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: color.textBrand,
    fontFamily: fontTheme.familyBody,
    fontSize: font.sizeCaption,
    lineHeight: font.lineHeightCaption,
    textDecorationLine: 'underline',
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    outline: 'none',
    ':focus-visible': {
      outlineStyle: 'solid',
      outlineWidth: borderWidth.widthFocusRing,
      outlineColor: color.border,
      borderRadius: radius.radiusSm,
    },
  },
});
