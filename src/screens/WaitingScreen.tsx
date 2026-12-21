import * as stylex from '@stylexjs/stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import hueColoring from '../assets/hue/waiting/hue-coloring.png';
import { PartyToolbar } from '../components/PartyToolbar';
import { HueAnimation } from '../hue/HueAnimation';
import { Timer } from '../components/Timer';
import { seatedPlayers } from '../crew';
import { secondsLeft, useCountdown } from '../hooks/useCountdown';
import { usePreloadPage } from '../pages';
import type { PartyConnection } from '../party';
import { usePartyState } from '../party/react';
import { PartyScreen } from './PartyScreen';

interface WaitingScreenProps {
  connection: PartyConnection;
  onExit: () => void;
}

/**
 * Figma "Waiting Page": Hue coloring while you wait. Two cases: someone else is picking this round's page, or a round
 * is already going and you'll join the next one (you arrived or came back mid-round).
 */
export function WaitingScreen({ connection, onExit }: WaitingScreenProps) {
  const state = usePartyState(connection);
  const phase = state.phase;
  const picking = phase.kind === 'picking' && phase.participants.includes(connection.me) ? phase : null;
  // Load the page being considered while waiting, so it's ready when coloring starts.
  usePreloadPage(phase.kind === 'picking' ? phase.previewPageId : null);
  const endsAt = picking ? picking.endsAt : phase.kind === 'coloring' ? (phase.round.countdown?.endsAt ?? null) : null;
  const msLeft = useCountdown(connection, endsAt);
  const pickerName = picking ? (state.players[picking.pickerId]?.name ?? 'Someone') : null;

  return (
    <PartyScreen
      layout="fill"
      top={
        <PartyToolbar
          players={seatedPlayers(state)}
          onExit={onExit}
          confirmExit
          timer={
            msLeft !== null ? (
              <Timer seconds={secondsLeft(msLeft)} label={picking ? 'left to pick a page' : 'left in this round'} />
            ) : undefined
          }
        />
      }
    >
      <div {...stylex.props(styles.content)} data-testid="waiting">
        <div {...stylex.props(styles.hueBox)}>
          <HueAnimation
            animation="coloring"
            still={<img src={hueColoring} alt="" width={329} height={268} {...stylex.props(styles.hue)} />}
            stillWhileLoading
            xstyle={styles.hueRive}
          />
        </div>
        <div {...stylex.props(styles.text)} role="status">
          <h1 {...stylex.props(styles.heading)}>Hang tight!</h1>
          <p {...stylex.props(styles.body)}>
            {pickerName
              ? `${pickerName} is choosing a page for the crew to color.`
              : 'A coloring round is in progress. You’ll join as soon as it’s wrapped up.'}
          </p>
        </div>
      </div>
    </PartyScreen>
  );
}

const styles = stylex.create({
  content: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: spacing.md,
    // Figma: 130px under the top bar (the fill layout's own 16px gap is already there).
    paddingTop: `calc(130px - ${spacing.sm})`,
  },
  // Hue's spot: the still image's size, so the screen doesn't shift when the animation takes over.
  hueBox: {
    position: 'relative',
    width: '329px',
    maxWidth: '100%',
    aspectRatio: '329 / 268',
  },
  hue: {
    display: 'block',
    width: '100%',
    height: 'auto',
  },
  // The Rive artboard (1481 × 1225) is a little taller than the image; centered on it.
  hueRive: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    transform: 'translateY(-50%)',
    aspectRatio: '1481 / 1225',
  },
  text: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.xs,
    width: '100%',
    textAlign: 'center',
    color: color.text,
  },
  heading: {
    margin: 0,
    fontFamily: fontTheme.familyHeading,
    fontWeight: 'normal',
    fontSize: font.sizeXl,
    lineHeight: font.lineHeightMd,
  },
  body: {
    margin: 0,
    fontFamily: fontTheme.familyBody,
    fontSize: font.sizeSm,
    lineHeight: font.lineHeightSm,
  },
});
