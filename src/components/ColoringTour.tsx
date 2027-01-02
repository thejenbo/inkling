import * as stylex from '@stylexjs/stylex';
import { type ReactNode, type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { Button, Modal, type TooltipPlacement } from 'themis-ds';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import { ButtonPicture } from './ButtonPicture';
import { TourSpotlight } from './TourSpotlight';
import { TourTooltip } from './TourTooltip';

/** The parts of the coloring screen the tips point at. */
export interface TourTargets {
  panel: RefObject<HTMLDivElement | null>;
  page: RefObject<HTMLDivElement | null>;
  recents: RefObject<HTMLDivElement | null>;
  history: RefObject<HTMLDivElement | null>;
  toolbar: RefObject<HTMLDivElement | null>;
  help: RefObject<HTMLButtonElement | null>;
}

/** What the player just did, so "Try it" tips can notice. */
export type TourSignal = 'hue' | 'pad' | 'fill' | 'pan' | 'zoom' | 'recents-open' | 'recents-closed' | 'redo' | 'done';

type TourState =
  | { kind: 'off' }
  | { kind: 'welcome' }
  | { kind: 'tip'; index: number }
  /** After skipping: the "No problem!" tip by the help button. */
  | { kind: 'skipped' };

interface Tip {
  title: string;
  tryIt: boolean;
  target: keyof TourTargets;
  placement: TooltipPlacement;
  /** The cutout's corner radius. */
  radius?: string;
  /** How far the cutout reaches past the target, in px (Figma pads the small buttons' highlights). */
  pad?: number;
  text: ReactNode;
}

const TIPS: readonly Tip[] = [
  {
    title: 'Pick a color',
    tryIt: true,
    target: 'panel',
    placement: 'top',
    text: 'Slide across the rainbow to pick a color, then drag inside the box below to make it lighter, darker, or softer.',
  },
  { title: 'Fill a shape', tryIt: true, target: 'page', placement: 'bottom', text: 'Tap any shape to fill it with your color.' },
  {
    title: 'Get a closer look',
    tryIt: true,
    target: 'page',
    placement: 'bottom',
    text: 'Pinch to zoom in and out, and drag to move around the page. Perfect for those teeny shapes!',
  },
  {
    title: 'Your color stash',
    tryIt: true,
    target: 'recents',
    placement: 'top',
    radius: `0 ${radius.radiusMd} ${radius.radiusMd} 0`,
    text: 'Colors you’ve used recently live here. You can slide it out to see more, or tuck it back for more coloring space.',
  },
  {
    title: 'Oops-proof controls',
    tryIt: true,
    target: 'history',
    placement: 'top',
    radius: radius.radiusMd,
    pad: 8,
    text: 'Undo your last fill, or redo it if you change your mind.',
  },
  {
    title: 'Your coloring crew',
    tryIt: false,
    target: 'toolbar',
    placement: 'bottom',
    text: (
      <>
        These are your fellow colorers. Tap <ButtonPicture done={false} /> when you’re happy with your page. Once
        everyone’s done, or time runs out, all the pages are revealed together!
      </>
    ),
  },
  {
    title: 'Need a refresher?',
    tryIt: false,
    target: 'help',
    placement: 'top',
    radius: radius.radiusMd,
    // Figma: a 60px window around the 40px button.
    pad: 10,
    text: 'Tap ? anytime to see these tips again.',
  },
];

/**
 * Tips that stay put while you try them say "Nice! Next" once you have (Figma): both parts of the color picker, or
 * both panning and zooming the page.
 */
function triedIt(title: string, tried: ReadonlySet<TourSignal>): boolean {
  if (title === 'Pick a color') return tried.has('hue') && tried.has('pad');
  if (title === 'Get a closer look') return tried.has('pan') && tried.has('zoom');
  return false;
}

const SEEN_KEY = 'inkling.tourSeen';
/** "No problem!" closes by itself after this long (spec: Help button). */
const SKIPPED_TIP_MS = 6000;
/** Fill a shape moves on this long after the first fill (spec: First-time tour). */
const FILL_ADVANCE_MS = 500;

/**
 * The first-time tour of the coloring page (spec: First-time tour, Help button). Offered once, by the "Want a quick
 * tour?" dialog; the help button starts it again. Everything done during it is real.
 */
export function useColoringTour(targets: TourTargets, { welcome }: { welcome?: boolean } = {}) {
  // By default the welcome shows on this browser's first coloring page; a scenario can say otherwise.
  const [state, setState] = useState<TourState>(() =>
    (welcome ?? !localStorage.getItem(SEEN_KEY)) ? { kind: 'welcome' } : { kind: 'off' },
  );
  const [caption, setCaption] = useState(false);
  // What the player has tried on the current tip. A ref, so signals that arrive together all count.
  const tried = useRef(new Set<TourSignal>());
  const [, setTriedCount] = useState(0);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const go = useCallback((next: TourState) => {
    clearTimeout(advanceTimer.current ?? undefined);
    advanceTimer.current = null;
    tried.current = new Set();
    setTriedCount(0);
    setCaption(false);
    setState(next);
  }, []);
  const tip = (index: number): TourState => (index >= TIPS.length ? { kind: 'off' } : { kind: 'tip', index });

  // "No problem!" closes by itself.
  useEffect(() => {
    if (state.kind !== 'skipped') return;
    const id = setTimeout(() => go({ kind: 'off' }), SKIPPED_TIP_MS);
    return () => clearTimeout(id);
  }, [state, go]);
  useEffect(() => () => clearTimeout(advanceTimer.current ?? undefined), []);

  const answerWelcome = (takeTour: boolean) => {
    localStorage.setItem(SEEN_KEY, '1');
    go(takeTour ? tip(0) : { kind: 'skipped' });
  };

  /** The player did something; a "Try it" tip may move on. */
  const notify = (signal: TourSignal) => {
    if (state.kind !== 'tip') return;
    tried.current.add(signal);
    setTriedCount(tried.current.size);
    const next = () => go(tip(state.index + 1));
    switch (TIPS[state.index].title) {
      case 'Fill a shape':
        if (signal === 'fill' && !advanceTimer.current) advanceTimer.current = setTimeout(() => ((advanceTimer.current = null), next()), FILL_ADVANCE_MS);
        break;
      case 'Your color stash':
        if (signal === 'recents-closed' && tried.current.has('recents-open')) next();
        break;
      case 'Oops-proof controls':
        if (signal === 'redo') next();
        break;
      case 'Your coloring crew':
        if (signal === 'done') setCaption(true);
        break;
    }
  };

  const active = state.kind === 'welcome' || state.kind === 'tip';
  const current = state.kind === 'tip' ? TIPS[state.index] : null;

  const element = (
    <>
      <Modal
        isOpen={state.kind === 'welcome'}
        onOpenChange={(open) => !open && state.kind === 'welcome' && answerWelcome(false)}
        isDismissable
        size="small"
        title="Want a quick tour?"
        showCloseButton
        hideActionBorder
        actions={
          <>
            <Button onPress={() => answerWelcome(true)} data-testid="tour-start">
              Sure, let’s go
            </Button>
            <Button variant="outline" onPress={() => answerWelcome(false)} data-testid="tour-decline">
              No thanks
            </Button>
          </>
        }
      >
        <p {...stylex.props(styles.body)}>
          It looks like it’s your first time coloring. Welcome! We’d love to show you how to use the coloring page with
          a few handy tips.
        </p>
      </Modal>
      {state.kind === 'tip' && current && (
        <div data-testid={`tour-tip-${state.index + 1}`}>
          <TourSpotlight key={state.index} targetRef={targets[current.target]} radius={current.radius} pad={current.pad} />
          <TourTooltip
            key={`tip-${state.index}`}
            targetRef={targets[current.target]}
            placement={current.placement}
            title={current.title}
            tryIt={current.tryIt}
            step={{ index: state.index + 1, count: TIPS.length }}
            caption={caption ? 'Whoops, not yet! Save that for when you’re done coloring.' : undefined}
            onDismiss={() => go(state.index === TIPS.length - 1 ? { kind: 'off' } : { kind: 'skipped' })}
            onSkip={state.index < TIPS.length - 1 ? () => go({ kind: 'skipped' }) : undefined}
            onPrev={state.index > 0 ? () => go(tip(state.index - 1)) : undefined}
            onNext={() => go(tip(state.index + 1))}
            nextLabel={
              state.index === TIPS.length - 1
                ? 'Got it'
                : triedIt(TIPS[state.index].title, tried.current)
                  ? 'Nice! Next'
                  : 'Next'
            }
          >
            {current.text}
          </TourTooltip>
        </div>
      )}
      {state.kind === 'skipped' && (
        <TourTooltip
          targetRef={targets.help}
          placement="top"
          title="No problem!"
          dismissable
          onDismiss={() => go({ kind: 'off' })}
        >
          You can always access the tour later by pressing the ? button.
        </TourTooltip>
      )}
    </>
  );

  return {
    /** Welcome dialog or a tip is up: the round's toasts wait. */
    active,
    /** The crew tip is up: "I’m done" only shows its caption. */
    onCrewTip: current?.title === 'Your coloring crew',
    /** The help button pulses after skipping. */
    pulseHelp: state.kind === 'skipped',
    start: () => go(tip(0)),
    end: () => go({ kind: 'off' }),
    notify,
    element,
  };
}

const styles = stylex.create({
  body: {
    margin: 0,
    fontFamily: fontTheme.familyBody,
    fontSize: font.sizeSm,
    lineHeight: font.lineHeightSm,
    color: color.text,
  },
});
