import * as stylex from '@stylexjs/stylex';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type Color, parseColor } from 'react-aria-components';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';

import { ColorControls } from '../components/ColorControls';
import { DoneToggle } from '../components/DoneToggle';
import { HistoryButtons } from '../components/HistoryButtons';
import { PageCanvas } from '../components/PageCanvas';
import { PartyToolbar } from '../components/PartyToolbar';
import { RecentColors } from '../components/RecentColors';
import { Timer } from '../components/Timer';
import { seatedPlayers } from '../crew';
import { secondsLeft, useCountdown } from '../hooks/useCountdown';
import { type Fill, PLACEHOLDER_PAGES, type PartyConnection, RULES, type RegionId } from '../party';
import { usePartyState } from '../party/react';
import { STAND_IN_ART } from '../pages/standIns';

/** One step of undo history: a shape and what it held before and after. */
interface Change {
  regionId: RegionId;
  before: Fill | null;
  after: Fill | null;
}

const MAX_RECENT = 4;

/**
 * The coloring round: the page, the color panel, recent colors, undo and redo, and "i'm done". Fills, color changes,
 * undo and redo are sent to the party as they happen; "i'm done" waits out a grace period on the phone first.
 */
export function ColoringScreen({ connection, onExit }: { connection: PartyConnection; onExit: () => void }) {
  const state = usePartyState(connection);
  const me = connection.me;
  const round = state.phase.kind === 'coloring' ? state.phase.round : null;
  const myColor = state.players[me]?.color ?? '#000000';

  // `current` follows the slider and pad as they move; `chosen` is the color last let go on, which recents track.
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

  const players = useMemo(
    () => seatedPlayers(state).map((p) => ({ ...p, done: round?.participants[p.id]?.done ?? false })),
    [state, round],
  );

  if (!round) return null;
  const mine = round.participants[me];
  const page = PLACEHOLDER_PAGES.find((p) => p.id === round.pageId);
  const art = STAND_IN_ART[round.pageId];
  if (!mine || !page || !art) return null;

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
    setUndoStack((s) => [...s, { regionId, before, after }]);
    setRedoStack([]);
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
  };

  /** A new current color. The one it replaces goes to recents if it was used for a fill. */
  const switchColor = (next: Color) => {
    const nextHex = next.toString('hex');
    setCurrent(next);
    if (nextHex === chosen) return;
    const used = Object.values(mine.fills).some((f) => f.color === chosen) || undoStack.some((c) => c.after?.color === chosen);
    setRecent((r) => (used ? [chosen, ...r] : r).filter((c, i, all) => c !== nextHex && all.indexOf(c) === i).slice(0, MAX_RECENT));
    setChosen(nextHex);
    void connection.send({ type: 'changeColor' });
  };

  const toggleDone = (on: boolean) => {
    if (grace) {
      // Taken back inside the grace period: nothing was sent, so nothing to undo.
      clearTimeout(graceTimer.current ?? undefined);
      setGrace(false);
    } else if (committedDone) {
      void connection.send({ type: 'takeBackDone' });
    } else if (on) {
      setGrace(true);
      graceTimer.current = setTimeout(() => {
        void connection.send({ type: 'markDone' }).finally(() => setGrace(false));
      }, RULES.doneGraceMs);
    }
  };

  return (
    <div {...stylex.props(styles.screen)} data-testid="coloring">
      <div {...stylex.props(styles.stage)}>
        <PageCanvas pageId={page.id} art={art} title={page.title} fills={mine.fills} onTap={fillRegion} />
        <div {...stylex.props(styles.top)}>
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
            current={hex}
            recent={recent}
            onPick={(c) => switchColor(parseColor(c).toFormat('hsb'))}
          />
        </div>
        <div {...stylex.props(styles.history)}>
          <HistoryButtons canUndo={undoStack.length > 0} canRedo={redoStack.length > 0} onUndo={undo} onRedo={redo} />
        </div>
      </div>
      <ColorControls value={current} onChange={setCurrent} onChangeEnd={switchColor} />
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
  // The page fills the space above the panel; the bars and tools float over it.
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
  history: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
  },
});
