import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import { HueWelcome } from '../hue/HueWelcome';

interface PartyWelcomeProps {
  hue: 'party' | 'party invite';
  /** What Hue says, next to him. */
  children: ReactNode;
  /**
   * The speech's width and right inset differ per screen in Figma: 146px flush right on setup, 171px 3px in on the
   * lobby (where the card is 338px, not the full 345px).
   * @default 'setup'
   */
  layout?: 'setup' | 'lobby';
}

/** Hue peeking over the card, with his line beside him. Shared by the setup and lobby screens. */
export function PartyWelcome({ hue, children, layout = 'setup' }: PartyWelcomeProps) {
  return (
    <div {...stylex.props(styles.welcome)}>
      <div {...stylex.props(styles.hue)}>
        <HueWelcome variant={hue} mirrored />
      </div>
      <p {...stylex.props(styles.speech, layout === 'lobby' && styles.speechLobby)} aria-live="polite">
        {children}
      </p>
    </div>
  );
}

const styles = stylex.create({
  welcome: {
    position: 'relative',
    // Hue peeks over the card: his frame ends exactly at the card's top edge.
    height: '98.012px',
  },
  hue: {
    // In Figma Hue starts 11px from the screen edge, 13px left of the content column.
    marginInlineStart: `calc(11px - ${spacing.md})`,
  },
  // Placed as in Figma, where the text box overlaps Hue's (mostly empty) frame rather than sharing the row with it.
  speech: {
    position: 'absolute',
    top: '2px',
    right: 0,
    margin: 0,
    width: '146px',
    textAlign: 'center',
    fontFamily: fontTheme.familyBody,
    fontWeight: font.weightBold,
    fontSize: font.sizeSm,
    lineHeight: font.lineHeightSm,
    color: color.text,
  },
  speechLobby: {
    width: '171px',
    right: '3px',
  },
});
