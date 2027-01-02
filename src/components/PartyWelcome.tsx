import * as stylex from '@stylexjs/stylex';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { duration, easing } from 'themis-ds/tokens/motion.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import { HueAnimation } from '../hue/HueAnimation';
import { HueWelcome } from '../hue/HueWelcome';

// Hue pops up a second after the screen appears, so the page has settled and the pop isn't lost to loading.
const HUE_DELAY_MS = 1_000;
// His line follows a beat after he shows up (Jenny, 2026-12-21).
const SPEECH_BEAT_MS = 1_000;
// If Hue's animation never starts (a stalled load), show the line anyway after this long.
const SPEECH_FALLBACK_MS = 4_000;
// How long each intro line stays before the next (time to read a short sentence).
const INTRO_LINE_MS = 3_000;
// The confetti runs about 4 seconds; if Hue's state machine never reports it ending (a stall), go on after this.
const CONFETTI_FALLBACK_MS = 6_000;

interface PartyWelcomeProps {
  hue: 'party' | 'party invite';
  /** What Hue says, next to him (after `intro`, if any; it then stays). */
  children: ReactNode;
  /**
   * Lines Hue says first, one at a time, a few seconds each, before `children`: for example introducing himself to
   * someone opening an invite. The speech area holds about three short lines, so they take turns rather than stack.
   */
  intro?: readonly string[];
  /**
   * Where Hue and his line are placed from: the content column on setup, the lobby's narrower card (338px, not the
   * full 345px) on the lobby.
   * @default 'setup'
   */
  layout?: 'setup' | 'lobby';
  /**
   * Play Hue's Rive animation instead of the still placeholder. The still one stays for reduced motion and if the
   * animation can't load.
   * @default false
   */
  animated?: boolean;
  /** Each time this goes up, the animated Hue throws confetti (the invite animation has it). */
  confetti?: number;
  /**
   * Called after each throw of confetti has cleared (Hue's state machine leaves its confetti state), or right away
   * when there's no animation to wait for (reduced motion, the still Hue, or it couldn't load). For holding the next
   * screen until it's done.
   */
  onConfettiDone?: () => void;
}

/** Hue peeking over the card, with his line beside him. Shared by the setup and lobby screens. */
export function PartyWelcome({
  hue,
  children,
  intro = [],
  layout = 'setup',
  animated = false,
  confetti = 0,
  onConfettiDone,
}: PartyWelcomeProps) {
  const still = <HueWelcome variant={hue} mirrored />;
  // With the animated Hue, his line waits for him, then fades in a beat later. The still Hue (reduced motion, or not
  // animated) is there from the start, and so is his line.
  const [waits] = useState(() => animated && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hueShown, setHueShown] = useState(!waits);
  const [speechShown, setSpeechShown] = useState(!waits);
  useEffect(() => {
    if (speechShown) return;
    const timer = setTimeout(() => setSpeechShown(true), hueShown ? SPEECH_BEAT_MS : SPEECH_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [hueShown, speechShown]);
  // Confetti: once it's thrown, wait for the state machine to enter "confetti" and then leave it.
  const playing = useRef<boolean | null>(waits ? null : false); // null: not known until Hue appears
  const confettiWait = useRef<{ seen: boolean; timer: ReturnType<typeof setTimeout> } | null>(null);
  const latestOnConfettiDone = useRef(onConfettiDone);
  latestOnConfettiDone.current = onConfettiDone;
  const confettiDone = () => {
    if (confettiWait.current) clearTimeout(confettiWait.current.timer);
    confettiWait.current = null;
    latestOnConfettiDone.current?.();
  };
  const confettiSeen = useRef(confetti);
  useEffect(() => {
    if (confetti <= confettiSeen.current) return;
    confettiSeen.current = confetti;
    if (playing.current === false) return confettiDone();
    if (confettiWait.current) clearTimeout(confettiWait.current.timer);
    confettiWait.current = { seen: false, timer: setTimeout(confettiDone, CONFETTI_FALLBACK_MS) };
    // confettiDone only reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confetti]);
  useEffect(
    () => () => {
      if (confettiWait.current) clearTimeout(confettiWait.current.timer);
    },
    [],
  );
  const appear = (isPlaying: boolean) => {
    setHueShown(true);
    playing.current = isPlaying;
    if (!isPlaying && confettiWait.current) confettiDone();
  };
  const stateChange = (states: string[]) => {
    const wait = confettiWait.current;
    if (!wait) return;
    if (states.includes('confetti')) wait.seen = true;
    else if (wait.seen) confettiDone();
  };

  // Which intro line he's on; past the last one, `children`.
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!speechShown || step >= intro.length) return;
    const timer = setTimeout(() => setStep((s) => s + 1), INTRO_LINE_MS);
    return () => clearTimeout(timer);
  }, [speechShown, step, intro.length]);
  return (
    <div {...stylex.props(styles.welcome, layout === 'lobby' && styles.welcomeLobby)}>
      <div {...stylex.props(styles.hue, layout === 'lobby' && styles.hueLobby, animated && styles.hueRive)}>
        {animated ? (
          <HueAnimation
            animation={hue === 'party' ? 'party wave' : 'party invite wave'}
            still={still}
            delayMs={HUE_DELAY_MS}
            triggers={{ confetti }}
            xstyle={styles.riveCanvas}
            onAppear={appear}
            onStateChange={stateChange}
          />
        ) : (
          still
        )}
      </div>
      <p
        {...stylex.props(styles.speech, layout === 'lobby' && styles.speechLobby, !speechShown && styles.speechHidden)}
        aria-live="polite"
      >
        {/* Each line fades in as he says it (keyed by step, so the next line fades in too). */}
        <span key={step} {...stylex.props(styles.line, speechShown && (waits || step > 0) && styles.speechIn)}>
          {step < intro.length ? intro[step] : children}
        </span>
      </p>
    </div>
  );
}

const speechInKeyframes = stylex.keyframes({
  from: { opacity: 0, transform: 'translateY(4px)' },
  to: { opacity: 1, transform: 'none' },
});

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
  // The lobby's card is narrower (338px, centered), so Hue and his line are placed from the card, not the column:
  // on wider screens the column grows and the card doesn't, and Hue was left hanging off its edge (Jenny,
  // 2026-12-30). Same width and centering as the card.
  welcomeLobby: { width: '338px', maxWidth: '100%', alignSelf: 'center' },
  // 8.5px left of the card (on a 393px phone, 19px from the screen edge, as before): further in than Figma's 11px,
  // because there the waving arm came down over the card's rounded corner, where its cut-off end showed. Here it
  // comes down on the card's straight top edge.
  hueLobby: { marginInlineStart: '-8.5px' },
  // The Rive canvas is taller than Hue's frame (room for confetti above) and sits on its bottom edge.
  hueRive: {
    position: 'relative',
    width: '219.362px',
    height: '98.012px',
  },
  // The `hue-peek` artboard is 4× the Figma frame: a quarter scale, on the frame's bottom edge.
  riveCanvas: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: '219.362px',
    // 647 / 884 of the width.
    height: '160.553px',
  },
  // Figma: 146px wide flush right on setup, 171px 3px in on the lobby, from the top, overlapping Hue's (mostly empty)
  // frame. Built to keep clear of Hue and the card on both (Jenny, 2026-12-30 for the lobby, 2027-01-01 for setup):
  // it starts 166px into the column, just past his ear, so on a narrow phone it narrows instead of sliding over him;
  // and a line that runs longer than three phone lines (a long host name in "You've been invited to join …'s coloring
  // party!", or larger type on wide screens) grows up into the space above rather than down onto the card. The box
  // ends 24px above the card (where three 24px lines from Figma's 2px top end) and is at least three lines tall, so
  // shorter lines still start at the top.
  speech: {
    position: 'absolute',
    left: '166px',
    right: 0,
    bottom: '24px',
    minHeight: '72px',
    margin: 0,
    textAlign: 'center',
    fontFamily: fontTheme.familyBody,
    fontWeight: font.weightBold,
    fontSize: font.sizeSm,
    lineHeight: font.lineHeightSm,
    color: color.text,
  },
  line: { display: 'block' },
  // Hidden until it's time (and out of the accessibility tree, so it's read as it appears).
  speechHidden: { visibility: 'hidden' },
  // Fades and rises a little into place; just appears with reduced motion.
  speechIn: {
    animationName: {
      default: speechInKeyframes,
      '@media (prefers-reduced-motion: reduce)': 'none',
    },
    animationDuration: duration.slow,
    animationTimingFunction: easing.standard,
    animationFillMode: 'both',
  },
  // The lobby's card is the welcome's width here, and Figma's text reaches half a pixel past it.
  speechLobby: { right: '-0.5px' },
});
