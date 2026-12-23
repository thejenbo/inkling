import { Alignment, Fit, Layout, RuntimeLoader, useRive } from '@rive-app/react-canvas';
import riveWasm from '@rive-app/canvas/rive.wasm?url';
import * as stylex from '@stylexjs/stylex';
import { useCallback, useEffect, useRef, useState } from 'react';

import hueReactions from '../assets/animations/hue_reactions.riv?url';
import type { HueReactionPose } from './HueReaction';

RuntimeLoader.setWasmUrl(riveWasm);

/** Each reaction's state machine in `hue_reactions.riv`. */
const MACHINES: Record<HueReactionPose, string> = {
  sunglasses: 'Sunglasses Machine',
  stars: 'Star Eyes Machine',
  hearts: 'Heart Eyes Machine',
  wow: 'Wow Eyes Machine',
};

/** The states of each machine's presence layer, driven by its `onScreen` input. */
type Presence = 'hidden' | 'pop up' | 'shown' | 'pop down';
const PRESENCE = new Set<string>(['hidden', 'pop up', 'shown', 'pop down']);

interface RiveReactionsProps {
  /** The reaction to show, or none: Hue pops down (and stays down). */
  pose: HueReactionPose | null;
  onLoadError: () => void;
  xstyle?: stylex.StyleXStyles;
}

/**
 * Hue popping up from the bottom edge with a looping reaction, and popping down again. One canvas for all the reveal's
 * pages: to change reactions he pops down, and while he's hidden the artboard is reset into the next reaction's
 * machine (a reset, so nothing keyed only by the last reaction, like its eyes, stays behind), then he pops back up.
 * Loaded lazily by `HueRevealReaction` (the runtime is large); use that instead.
 */
export default function RiveReactions({ pose, onLoadError, xstyle }: RiveReactionsProps) {
  // The machine loaded on the artboard (none until the first reaction), and where its presence layer is.
  const machine = useRef<string | null>(null);
  const presence = useRef<Presence>('hidden');
  const target = useRef(pose);
  target.current = pose;
  // The machine on screen, for the canvas's data attribute; null until the first reaction.
  const [loaded, setLoaded] = useState<string | null>(null);

  const { rive, RiveComponent } = useRive({
    src: hueReactions,
    artboard: 'iPhone 16 Pro - 1',
    autoplay: false,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.BottomCenter }),
    onLoadError,
    onStateChange: (event) => {
      if (!Array.isArray(event.data)) return;
      const states = event.data.map(String).filter((s): s is Presence => PRESENCE.has(s));
      const now = states[states.length - 1];
      if (!now) return;
      presence.current = now;
      if (now === 'hidden') syncRef.current();
    },
  });

  const setOnScreen = useCallback(
    (value: boolean) => {
      if (!rive || !machine.current) return;
      const input = rive.stateMachineInputs(machine.current)?.find((i) => i.name === 'onScreen');
      if (input) input.value = value;
    },
    [rive],
  );

  // Bring Hue in line with the pose asked for. Run again whenever he reaches "hidden".
  const sync = useCallback(() => {
    if (!rive) return;
    const want = target.current ? MACHINES[target.current] : null;
    if (want === machine.current) {
      // Popping down to the same reaction (swiped back): he comes back up once he's down.
      setOnScreen(want !== null);
      return;
    }
    setOnScreen(false);
    if (want === null || (machine.current !== null && presence.current !== 'hidden')) return;
    rive.reset({ stateMachines: want, autoplay: true });
    machine.current = want;
    presence.current = 'hidden';
    setOnScreen(true);
    setLoaded(want);
  }, [rive, setOnScreen]);
  const syncRef = useRef(sync);
  syncRef.current = sync;

  useEffect(() => {
    sync();
  }, [sync, pose]);

  return (
    <RiveComponent
      {...stylex.props(styles.canvas, xstyle, loaded === null && styles.waiting)}
      aria-hidden="true"
      data-testid="hue-reaction-rive"
      data-machine={loaded ?? undefined}
    />
  );
}

const styles = stylex.create({
  canvas: { pointerEvents: 'none' },
  // Before the first reaction, the artboard shows its design-time pose.
  waiting: { visibility: 'hidden' },
});
