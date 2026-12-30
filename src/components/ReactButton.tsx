import * as stylex from '@stylexjs/stylex';
import { useRef, useState } from 'react';
import { useUNSAFE_PortalContext } from 'react-aria';
import { createPortal } from 'react-dom';
import { DismissableTooltip, IconButton } from 'themis-ds';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import reactActiveDoodle from '../assets/doodles/react-active.svg';
import reactDoodle from '../assets/doodles/react.svg';
import { type Sticker, STICKERS } from '../party';
import { MenuSticker, STICKER_NAMES } from './StickerArt';

interface ReactButtonProps {
  /** Whose page it is, for the labels ("jenbo’s page", or "your page"). */
  pageName: string;
  /** Stickers the viewer already put on this page: each one goes on once. */
  sent: ReadonlySet<Sticker>;
  onReact: (sticker: Sticker) => void;
  /** Pulse a few times to point it out (the first time a player sees the reveal). Still with reduced motion. */
  pulse?: boolean;
}

/**
 * Figma "Result Actions" react button and "Reaction Menu": an outline IconButton with a doodled smiley and a "react"
 * label, which opens the four stickers in a Themis DismissableTooltip above it (no title or close button; a tap
 * outside or Escape closes it). Picking a sticker sends it and closes the menu. A sticker already sent to this page
 * is shown pressed and can't be sent again. While the menu is open the smiley is the active one (Figma: filled in
 * yellow, with pink cheeks).
 */
export function ReactButton({ pageName, sent, onReact, pulse = false }: ReactButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const active = open;
  // Themis's own overlay container, inside the theme.
  const { getContainer } = useUNSAFE_PortalContext();
  const container = getContainer?.() ?? document.body;
  return (
    <>
      <IconButton
        ref={ref}
        aria-label={`React to ${pageName}`}
        aria-expanded={open}
        variant="outline"
        tone="neutral"
        size="medium"
        onPress={() => setOpen((o) => !o)}
        data-testid="react"
        data-active={active || undefined}
        xstyle={pulse && styles.pulse}
      >
        <span {...stylex.props(styles.content)}>
          <img src={active ? reactActiveDoodle : reactDoodle} alt="" width={20} height={17} {...stylex.props(styles.doodle)} />
          <span {...stylex.props(styles.label)}>react</span>
        </span>
      </IconButton>
      {/* In Themis's overlay container: the slide is clipped and scrolls sideways, which would misplace the menu. */}
      {createPortal(
        <DismissableTooltip
          triggerRef={ref}
          isOpen={open}
          onOpenChange={setOpen}
          placement="top end"
          showCloseButton={false}
          closeOnInteractOutside
        >
          <span {...stylex.props(styles.menu)} role="group" aria-label="Stickers" data-testid="reaction-menu">
            {STICKERS.map((s) => {
              const done = sent.has(s);
              return (
                <IconButton
                  key={s}
                  aria-label={done ? `${STICKER_NAMES[s]} sticker, sent` : `Send a ${STICKER_NAMES[s]} sticker`}
                  aria-pressed={done}
                  isDisabled={done}
                  variant="subtle"
                  tone="neutral"
                  size="medium"
                  onPress={() => {
                    onReact(s);
                    setOpen(false);
                  }}
                  data-testid={`send-${s}`}
                >
                  <MenuSticker sticker={s} />
                </IconButton>
              );
            })}
          </span>
        </DismissableTooltip>,
        container,
      )}
    </>
  );
}

// The help button's pulse.
const pulseKeyframes = stylex.keyframes({
  '0%': { transform: 'scale(1)' },
  '50%': { transform: 'scale(1.15)' },
  '100%': { transform: 'scale(1)' },
});

const styles = stylex.create({
  pulse: {
    animationName: {
      default: pulseKeyframes,
      '@media (prefers-reduced-motion: reduce)': 'none',
    },
    animationDuration: '700ms',
    animationIterationCount: 3,
    animationTimingFunction: 'ease-in-out',
  },
  content: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  doodle: { display: 'block' },
  // As on the exit button: Figma sets this label at 11px, between the 10px and 12px steps of the type scale.
  label: {
    fontFamily: fontTheme.familyHeading,
    fontWeight: font.weightSemibold,
    fontSize: '11px',
    lineHeight: 'normal',
  },
  menu: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing['2xs'],
  },
});
