import * as stylex from '@stylexjs/stylex';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type Color, parseColor } from 'react-aria-components';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import { Button as AriaButton } from 'react-aria-components';

import { ButtonPicture } from '../components/ButtonPicture';
import { ColorControls } from '../components/ColorControls';
import { type TourTargets, useColoringTour } from '../components/ColoringTour';
import { DoneToggle } from '../components/DoneToggle';
import { HelpButton } from '../components/HelpButton';
import { HistoryButtons } from '../components/HistoryButtons';
import { PageCanvas } from '../components/PageCanvas';
import { PartyToolbar } from '../components/PartyToolbar';
import { RecentColors, SLOTS } from '../components/RecentColors';
import { StillThereModal } from '../components/StillThereModal';
import { Timer } from '../components/Timer';
import { seatedPlayers } from '../crew';
import { secondsLeft, useCountdown } from '../hooks/useCountdown';
import { useRoundToasts } from '../hooks/useRoundToasts';
import { activeParticipants, type Fill, PAGES, type PartyConnection, RULES, type RegionId, type Round } from '../party';
import { usePartyState } from '../party/react';
import { usePageArt } from '../pages';
import { useKeepColoringReminder } from '../hooks/useKeepColoringReminder';
import { ToastLine } from '../toastLine';

/** One step of undo history: a shape and what it held before and after. */
interface Change {
  regionId: RegionId;
  before: Fill | null;
  after: Fill | null;
}

/** Colors used for fills that are kept: enough to fill the recent colors strip even when one is the current color. */
const MAX_RECENT = SLOTS + 1;

/** What happens next once "i'm done" commits, for its toast (Figma: the three "You’re marked done" toasts). */
function doneMessage(round: Round, me: string, now: number): string {
  const active = activeParticipants(round);
  const others = active.filter((p) => p.playerId !== me);
  if (others.every((p) => p.done)) return 'You’re marked done. Hang tight - the reveal will begin in a few seconds!';
  const doneAfter = active.filter((p) => p.done || p.playerId === me).length;
  const wrapUpNext = !round.countdown && doneAfter >= Math.ceil(active.length / 2) && now >= round.startedAt + RULES.earliestWrapUpMs;
  if (wrapUpNext) return 'You’re marked done. The wrap-up counter will begin in a few seconds!';
  return 'You’re marked done. Feel free to color til the round is over!';
}

/**
 * The coloring round: the page, the color panel, recent colors, undo and redo, and "i'm done". Fills, color changes,
 * undo and redo are sent to the party as they happen; "i'm done" waits out a grace period on the phone first.
 */
export function ColoringScreen({
  connection,
  onExit,
  tourWelcome,
}: {
  connection: PartyConnection;
  onExit: () => void;
  /** Offer the first-time tour. By default, only if this browser hasn't seen it (scenarios decide for themselves). */
  tourWelcome?: boolean;
}) {
  const state = usePartyState(connection);
  const me = connection.me;
  const round = state.phase.kind === 'coloring' ? state.phase.round : null;
  const myColor = state.players[me]?.color ?? '#000000';

  // `current` follows the slider and pad as they move; `chosen` is the color last let go on. `recent` holds colors used
  // for fills, most recently used first (a color only joins once it has filled something).
  const [current, setCurrent] = useState<Color>(() => parseColor(myColor).toFormat('hsb'));
  const [chosen, setChosen] = useState(() => parseColor(myColor).toString('hex'));
  const [recent, setRecent] = useState<string[]>([]);
  const [undoStack, setUndoStack] = useState<Change[]>([]);
  const [redoStack, setRedoStack] = useState<Change[]>([]);

  // "i'm done" shows right away but is only sent after the grace period (spec: "I'm done").
  const [grace, setGrace] = useState(false);
  const graceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(graceTimer.current ?? undefined), []);

  const msLeft = useCountdown(connection, round?.countdown?.endsAt ?? null);

  // The round's toasts, one at a time, waiting while the tour runs.
  const [line] = useState(() => new ToastLine());
  useEffect(() => () => line.clear(), [line]);
  const { minuteOffered } = useRoundToasts({ connection, line, doneIsPending: grace });
  const reminder = useKeepColoringReminder({
    connection,
    line,
    committedDone: round?.participants[me]?.done ?? false,
    msLeft,
  });

  const targets: TourTargets = {
    panel: useRef<HTMLDivElement>(null),
    page: useRef<HTMLDivElement>(null),
    recents: useRef<HTMLDivElement>(null),
    history: useRef<HTMLDivElement>(null),
    toolbar: useRef<HTMLDivElement>(null),
    help: useRef<HTMLButtonElement>(null),
  };
  const tour = useColoringTour(targets, { welcome: tourWelcome });
  useEffect(() => line.hold(tour.active), [line, tour.active]);
  // The +1:00 offer can't wait: it ends the tour (spec: First-time tour).
  const endTour = tour.end;
  useEffect(() => {
    if (minuteOffered && tour.active) endTour();
  }, [minuteOffered, tour.active, endTour]);

  // The done toast's picture of the button acts like the button; it calls the latest toggle.
  const toggleDoneRef = useRef<(on: boolean) => void>(() => {});

  // The crew's done checks. Yours shows as soon as you tap "i'm done", on your phone only: the party hears it (and
  // everyone else sees it) once the done toast's timer runs out without you taking it back.
  const players = useMemo(
    () =>
      seatedPlayers(state).map((p) => ({
        ...p,
        done: (round?.participants[p.id]?.done ?? false) || (p.id === me && grace),
      })),
    [state, round, me, grace],
  );

  // Usually loaded already (the picker's choice starts it loading); the page area stays empty until it arrives.
  const art = usePageArt(round?.pageId);

  if (!round) return null;
  const mine = round.participants[me];
  const page = PAGES.find((p) => p.id === round.pageId);
  if (!mine || !page) return null;

  const hex = current.toString('hex');
  const committedDone = mine.done;
  const showDone = grace || committedDone;

  const paint = (regionId: RegionId, fill: Fill | null, cause: 'fill' | 'undo' | 'redo') => {
    void connection.send({ type: 'paint', regionId, fill, cause });
  };

  const fillRegion = (regionId: RegionId) => {
    const before = mine.fills[regionId] ?? null;
    if (before?.color === hex) return;
    const after: Fill = { type: 'solid', color: hex };
    paint(regionId, after, 'fill');
    reminder.onFill();
    setRecent((r) => [hex, ...r.filter((c) => c !== hex)].slice(0, MAX_RECENT));
    setUndoStack((s) => [...s, { regionId, before, after }]);
    setRedoStack([]);
    tour.notify('fill');
  };

  const undo = () => {
    const last = undoStack.at(-1);
    if (!last) return;
    paint(last.regionId, last.before, 'undo');
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s, last]);
  };

  const redo = () => {
    const last = redoStack.at(-1);
    if (!last) return;
    paint(last.regionId, last.after, 'redo');
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s, last]);
    tour.notify('redo');
  };

  /** A new current color. It joins the recent colors only once it fills something. */
  const switchColor = (next: Color) => {
    const nextHex = next.toString('hex');
    setCurrent(next);
    if (nextHex === chosen) return;
    setChosen(nextHex);
    void connection.send({ type: 'changeColor' });
  };

  const toggleDone = (on: boolean) => {
    // On the crew tip, the button is only being shown off.
    if (tour.onCrewTip) return tour.notify('done');
    if (grace) {
      // Taken back inside the grace period: nothing was sent, so nothing to undo.
      clearTimeout(graceTimer.current ?? undefined);
      setGrace(false);
      line.remove('done');
    } else if (committedDone) {
      void connection.send({ type: 'takeBackDone' });
    } else if (on) {
      setGrace(true);
      line.push('done', 'button', {
        description: doneMessage(round, me, connection.serverNow()),
        timeout: RULES.doneGraceMs,
        showTimer: true,
        children: (
          <span {...stylex.props(styles.undoHint)}>
            Tap
            <AriaButton aria-label="done, tap to undo" onPress={() => toggleDoneRef.current(false)} {...stylex.props(styles.pictureButton)}>
              <ButtonPicture done />
            </AriaButton>
            to undo.
          </span>
        ),
      });
      graceTimer.current = setTimeout(() => {
        line.remove('done');
        void connection.send({ type: 'markDone' }).finally(() => setGrace(false));
      }, RULES.doneGraceMs);
    }
  };
  toggleDoneRef.current = toggleDone;

  const stillThere = mine.nudgedAt !== null && !mine.idle && !mine.done;

  return (
    <div {...stylex.props(styles.screen)} data-testid="coloring">
      <div
        {...stylex.props(styles.stage)}
        // Any touch on the page (a tap, a drag, a pinch) counts as still coloring, for the keep-coloring reminder.
        onPointerDownCapture={(e) => {
          if ((e.target as Element).closest('[data-testid="page-canvas"]')) reminder.onTouch();
        }}
      >
        {art && <PageCanvas pageId={page.id} art={art} title={page.title} fills={mine.fills} onTap={fillRegion} onGesture={tour.notify} />}
        {/* What the "Fill a shape" tip highlights: the page between the top bar and the tools. */}
        <div ref={targets.page} {...stylex.props(styles.pageTarget)} aria-hidden="true" />
        <div ref={targets.toolbar} {...stylex.props(styles.top)}>
          <PartyToolbar
            players={players}
            onExit={onExit}
            confirmExit
            action={<DoneToggle isDone={showDone} onChange={toggleDone} />}
            timer={msLeft === null ? null : <Timer seconds={secondsLeft(msLeft)} label="left in this round" />}
          />
        </div>
        <div {...stylex.props(styles.recents)}>
          <RecentColors
            ref={targets.recents}
            onOpenChange={(open) => tour.notify(open ? 'recents-open' : 'recents-closed')}
            current={hex}
            // The current color has its own swatch.
            recent={recent.filter((c) => c !== hex)}
            onPick={(c) => switchColor(parseColor(c).toFormat('hsb'))}
          />
        </div>
        <div {...stylex.props(styles.tools)}>
          <HelpButton ref={targets.help} onPress={tour.start} pulse={tour.pulseHelp} />
          <HistoryButtons
            ref={targets.history}
            canUndo={undoStack.length > 0}
            canRedo={redoStack.length > 0}
            onUndo={undo}
            onRedo={redo}
          />
        </div>
      </div>
      <ColorControls
        ref={targets.panel}
        value={current}
        onChange={setCurrent}
        onChangeEnd={(c, control) => {
          switchColor(c);
          tour.notify(control);
        }}
      />
      {tour.element}
      <StillThereModal isOpen={stillThere} onAnswer={() => void connection.send({ type: 'stillHere' })} />
    </div>
  );
}

const styles = stylex.create({
  screen: {
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    maxWidth: '430px',
    height: '100dvh',
    marginInline: 'auto',
    backgroundColor: color.background,
    overflow: 'hidden',
  },
  // The page fills the space above the panel, running under the bars and tools that float over it (Figma).
  stage: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    flexGrow: 1,
    minHeight: 0,
  },
  top: {
    position: 'absolute',
    insetInline: 0,
    top: 0,
    display: 'flex',
    paddingInline: spacing.md,
    paddingTop: 'calc(env(safe-area-inset-top) + 8px)',
  },
  recents: {
    position: 'absolute',
    left: 0,
    bottom: spacing.md,
  },
  // Help sits above undo and redo, at the right edge (Figma), 8px above them (spec: Help button).
  tools: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    // Figma: 16px between help and undo and redo.
    gap: spacing.sm,
  },
  pageTarget: {
    position: 'absolute',
    insetInline: 0,
    top: 'calc(env(safe-area-inset-top) + 56px)',
    bottom: '87px',
    pointerEvents: 'none',
  },
  undoHint: {
    display: 'inline-flex',
    alignItems: 'center',
    fontSize: font.sizeCaption,
    lineHeight: font.lineHeightCaption,
  },
  pictureButton: {
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
  },
});
