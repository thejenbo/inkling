import * as stylex from '@stylexjs/stylex';
import { lazy, type ReactNode, Suspense, useEffect, useRef, useState } from 'react';

// The Rive runtime is large, so it loads after the screen does.
const RiveCanvas = lazy(() => import('./RiveCanvas'));

/** Hue's Rive animations. */
export type HueAnimationName = 'party wave' | 'party invite wave' | 'coloring';

interface HueAnimationProps {
  animation: HueAnimationName;
  /** The still Hue: shown with reduced motion on, if the animation can't load, and (see `stillWhileLoading`) before it starts. */
  still: ReactNode;
  /**
   * Show the still Hue until the animation starts. Off for animations that begin from nothing (like popping up), where
   * the still pose would flash first.
   * @default false
   */
  stillWhileLoading?: boolean;
  /**
   * Fade the animation in as it starts, for one that begins mid-pose (like a loop) rather than from nothing.
   * @default false
   */
  fadeIn?: boolean;
  /**
   * How long after the screen appears to start, in ms (or once the file has loaded, if that's later).
   * @default 0
   */
  delayMs?: number;
  /**
   * Fire the state machine's trigger inputs: each time a count goes up, its trigger fires once (for example
   * `{ confetti: 2 }` after two celebrations). A rise before the animation starts fires once as it starts. Ignored for
   * inputs the state machine doesn't have.
   */
  triggers?: Record<string, number>;
  /** Size and place the canvas. The still Hue isn't styled by this. */
  xstyle?: stylex.StyleXStyles;
  /**
   * Called once, when Hue shows up: as the animation starts (`playing` true), or right away when the still Hue is
   * shown instead (`playing` false: reduced motion, or the animation couldn't load). For things timed to follow him in.
   */
  onAppear?: (playing: boolean) => void;
  /** Called with the names of the states the state machine enters, while it's playing. */
  onStateChange?: (states: string[]) => void;
}

/** Hue animated with Rive, falling back to a still Hue. Decorative. */
export function HueAnimation({
  animation,
  still,
  stillWhileLoading = false,
  fadeIn = false,
  delayMs = 0,
  triggers,
  xstyle,
  onAppear,
  onStateChange,
}: HueAnimationProps) {
  const [reduceMotion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [failed, setFailed] = useState(false);
  const [started, setStarted] = useState(false);
  const [startAt] = useState(() => performance.now() + delayMs);

  // Tell onAppear once, whichever Hue shows up.
  const appeared = useRef(false);
  const latestOnAppear = useRef(onAppear);
  latestOnAppear.current = onAppear;
  const shown = reduceMotion || failed || started;
  useEffect(() => {
    if (!shown || appeared.current) return;
    appeared.current = true;
    latestOnAppear.current?.(started && !reduceMotion && !failed);
  }, [shown, started, reduceMotion, failed]);

  if (reduceMotion || failed) return <>{still}</>;
  return (
    <>
      {stillWhileLoading && !started && still}
      <Suspense fallback={null}>
        <RiveCanvas
          animation={animation}
          startAt={startAt}
          onStart={() => setStarted(true)}
          onLoadError={() => setFailed(true)}
          triggers={triggers}
          onStateChange={onStateChange}
          fadeIn={fadeIn}
          xstyle={xstyle}
        />
      </Suspense>
    </>
  );
}
