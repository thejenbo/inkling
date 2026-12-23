import { Alignment, Fit, Layout, RuntimeLoader, useRive } from '@rive-app/react-canvas';
// The runtime's WebAssembly, served with the app rather than fetched from Rive's CDN. (It comes with
// @rive-app/react-canvas, which depends on @rive-app/canvas.)
import riveWasm from '@rive-app/canvas/rive.wasm?url';
import * as stylex from '@stylexjs/stylex';
import { duration, easing } from 'themis-ds/tokens/motion.stylex';
import { useEffect, useRef, useState } from 'react';

import hueLoader from '../assets/animations/hue_loader.riv?url';
import hueOverModal from '../assets/animations/hue_over_modal.riv?url';
import type { HueAnimationName } from './HueAnimation';

RuntimeLoader.setWasmUrl(riveWasm);

/** Where each of Hue's animations lives in the Rive files. */
const ANIMATIONS: Record<HueAnimationName, { src: string; artboard: string; stateMachine: string; alignment: Alignment }> = {
  // `hue-peek` is 884 × 647: Hue's bottom edge is the artboard's, with room above for confetti.
  'party wave': { src: hueOverModal, artboard: 'hue-peek', stateMachine: 'Party Hue Wave', alignment: Alignment.BottomCenter },
  'party invite wave': {
    src: hueOverModal,
    artboard: 'hue-peek',
    stateMachine: 'Party Hue Invite Wave',
    alignment: Alignment.BottomCenter,
  },
  // 1481 × 1225: Hue lying on his tummy, coloring, on a loop. The file's "Coloring" is the same without the party hat.
  coloring: {
    src: hueLoader,
    artboard: 'iPhone 16 Pro Max - 1',
    stateMachine: 'Party Coloring',
    alignment: Alignment.Center,
  },
};

interface RiveCanvasProps {
  animation: HueAnimationName;
  /** When to start, as a `performance.now()` time (or once the file has loaded, if that's later). */
  startAt: number;
  /** Called when it starts playing. */
  onStart: () => void;
  onLoadError: () => void;
  /** See `HueAnimation`. */
  triggers?: Record<string, number>;
  /** Called with the names of the states the state machine enters (for example `["confetti"]`, then `["exit"]`). */
  onStateChange?: (states: string[]) => void;
  /** See `HueAnimation`. */
  fadeIn?: boolean;
  xstyle?: stylex.StyleXStyles;
}

/**
 * The Rive runtime and a canvas playing one of Hue's state machines. Loaded lazily by `HueAnimation` (the runtime is
 * large); use that instead. Hidden until it starts.
 */
export default function RiveCanvas({ animation, startAt, onStart, onLoadError, triggers, onStateChange, fadeIn, xstyle }: RiveCanvasProps) {
  const { src, artboard, stateMachine, alignment } = ANIMATIONS[animation];
  const latestOnStateChange = useRef(onStateChange);
  latestOnStateChange.current = onStateChange;
  const { rive, RiveComponent } = useRive({
    src,
    artboard,
    stateMachines: stateMachine,
    autoplay: false,
    layout: new Layout({ fit: Fit.Contain, alignment }),
    onLoadError,
    onStateChange: (event) => {
      if (Array.isArray(event.data)) latestOnStateChange.current?.(event.data.map(String));
    },
  });
  const [started, setStarted] = useState(false);

  // `rive` is set once the file has loaded.
  useEffect(() => {
    if (!rive) return;
    const timer = setTimeout(
      () => {
        rive.play(stateMachine);
        setStarted(true);
        onStart();
      },
      Math.max(0, startAt - performance.now()),
    );
    return () => clearTimeout(timer);
    // onStart is a callback from the parent; starting once per loaded file is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rive, stateMachine, startAt]);

  // Fire a trigger each time its count goes up. If it went up before the start, it fires (once) as Hue starts.
  const fired = useRef<Record<string, number>>({});
  useEffect(() => {
    if (!rive || !started || !triggers) return;
    const inputs = rive.stateMachineInputs(stateMachine) ?? [];
    for (const [name, count] of Object.entries(triggers)) {
      const seen = fired.current[name] ?? 0;
      fired.current[name] = count;
      if (count <= seen) continue;
      inputs.find((input) => input.name === name)?.fire();
    }
  }, [rive, started, stateMachine, triggers]);

  return (
    <RiveComponent
      {...stylex.props(styles.canvas, fadeIn && styles.fade, xstyle, !started && (fadeIn ? styles.faded : styles.waiting))}
      aria-hidden="true"
      data-testid="hue-rive"
      data-started={started || undefined}
    />
  );
}

const styles = stylex.create({
  canvas: { pointerEvents: 'none' },
  // Before it starts, the canvas could show a pose from mid-animation.
  waiting: { visibility: 'hidden' },
  fade: {
    transitionProperty: 'opacity',
    transitionDuration: duration.slow,
    transitionTimingFunction: easing.standard,
  },
  faded: { opacity: 0 },
});
