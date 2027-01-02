import {
  type BotProfile,
  type Command,
  createSimulatedParty,
  currentPicker,
  DEFAULT_BOTS,
  type Guest,
  type PartyState,
  PAGES,
  RULES,
  type SimulatedParty,
  SkippingClock,
} from './party';

/**
 * Scenarios for the prototype (spec: Prototype: demo mode and testing): `?scenario=<name>` opens straight into a
 * moment of a simulated party, for links next to each decision in the case study, and `?demo` lists them on the entry
 * screen. Each one skips the party ahead to just before its moment, opens the screen, then plays the moment itself a
 * second later, so its toast or change happens in front of the viewer. After that, the party carries on as usual.
 */
export interface Scenario {
  name: string;
  title: string;
  /** One line for the demo menu: what you'll see. */
  description: string;
  group: ScenarioGroup;
  /** `joiner`: a pretend player created the party and you join it. @default 'creator' */
  role?: 'creator' | 'joiner';
  /** The pretend players, if not the usual three. */
  bots?: readonly BotProfile[];
  /** Show the first-time tour's welcome on the coloring page. @default false */
  tour?: boolean;
  /** Before the screen opens: skip to just before the moment. */
  setup(run: ScenarioRun): void;
  /** About a second after the screen opens: the moment itself. */
  then?(run: ScenarioRun): void;
  /** True once the party is where this scenario promises (for tests). */
  check(state: PartyState, me: string): boolean;
}

export type ScenarioGroup = 'Before coloring' | 'Coloring' | 'After the round';
export const SCENARIO_GROUPS: readonly ScenarioGroup[] = ['Before coloring', 'Coloring', 'After the round'];

export interface ScenarioRun {
  party: SimulatedParty;
  clock: SkippingClock;
  me: string;
  /** How many pretend players this party has. */
  botCount: number;
  state(): PartyState;
  /** Do something as yourself. */
  act(command: Command): void;
  /** Do something as a pretend player. */
  as(playerId: string, command: Command): void;
  skip(ms: number): void;
  /** Skips ahead in steps until `done` holds. Throws if it never does, so a broken scenario fails its test. */
  until(done: (state: PartyState) => boolean, options?: { stepMs?: number; maxMs?: number }): void;
}

export interface StartedScenario {
  scenario: Scenario;
  party: SimulatedParty;
  clock: SkippingClock;
  /** Plays the moment; call it about a second after the screen opens. */
  then: () => void;
}

const MIN = 60_000;
const [MO, PRIYA, SAM] = ['bot-mo', 'bot-priya', 'bot-sam'] as const;

/** The usual pretend players, changed for one scenario. */
function bots(change: Partial<BotProfile> | ((b: BotProfile) => Partial<BotProfile>)): BotProfile[] {
  return DEFAULT_BOTS.map((b) => ({ ...b, ...(typeof change === 'function' ? change(b) : change) }));
}
/** Pretend players who take their time, so nobody finishes unless the scenario says so. */
const slowBots = bots({ colorForMs: 45 * MIN, addMinuteChance: 0 });

const phase = (s: PartyState) => s.phase.kind;
const round = (s: PartyState) => (s.phase.kind === 'coloring' ? s.phase.round : null);

/** From a new party (you created it) to your pick: everyone joins, and you start it if it isn't full. */
function toPicking(run: ScenarioRun) {
  run.until((s) => Object.keys(s.players).length === run.botCount + 1, { stepMs: 500 });
  const ph = run.state().phase;
  if (ph.kind === 'lobby' && ph.countdownEndsAt === null) run.act({ type: 'startRound' });
  run.until((s) => phase(s) === 'picking');
}

/** On to coloring Barnyard Angels, with a few shapes filled. */
function startColoring(run: ScenarioRun, { fills = 3 } = {}) {
  toPicking(run);
  run.act({ type: 'previewPage', pageId: 'barnyard-angels' });
  run.act({ type: 'confirmPage' });
  paint(run, fills);
}

const PALETTE = ['#fd7e80', '#ffd754', '#80bdfe', '#98ff54', '#bc81fe', '#ff8d54', '#54ffdd', '#fe75b3'];
let painted = 0;

/** Fills your next few shapes, in the page's own order. */
function paint(run: ScenarioRun, count: number) {
  const r = round(run.state());
  if (!r) return;
  const regions = PAGES.find((p) => p.id === r.pageId)?.regionIds ?? [];
  for (let i = 0; i < count && regions.length > 0; i++, painted++) {
    const regionId = regions[painted % regions.length]!;
    run.act({ type: 'paint', regionId, fill: { type: 'solid', color: PALETTE[painted % PALETTE.length]! }, cause: 'fill' });
  }
}

/** Skips to `msBefore` before the pick's time runs out. */
function toPickDeadline(run: ScenarioRun, msBefore: number) {
  toPicking(run);
  const ph = run.state().phase;
  if (ph.kind === 'picking') run.skip(ph.endsAt - run.clock.now() - msBefore);
}

/** Keeps you active through a long skip (a fill every few minutes), so you're never nudged. */
function colorFor(run: ScenarioRun, ms: number) {
  const step = 3 * MIN;
  for (let t = 0; t < ms; t += step) {
    run.skip(Math.min(step, ms - t));
    paint(run, 1);
  }
}

export const SCENARIOS: readonly Scenario[] = [
  // ─── Before coloring ──────────────────────────────────────────────────────────────────────────────────────────
  {
    name: 'lobby',
    title: 'The lobby',
    description: 'Friends arrive by link. When the fourth one lands, the party starts on its own.',
    group: 'Before coloring',
    setup: (run) => run.until((s) => Object.keys(s.players).length === 3, { stepMs: 500 }),
    check: (s) => phase(s) === 'lobby' && Object.keys(s.players).length === 3,
  },
  {
    name: 'pick',
    title: 'Your turn to pick',
    description: 'You pick the page for everyone. With 0:30 left, Hue offers to choose for you.',
    group: 'Before coloring',
    setup: (run) => toPickDeadline(run, RULES.pickNudgeMs + 2_000),
    check: (s, me) => s.phase.kind === 'picking' && s.phase.pickerId === me,
  },
  {
    name: 'hue-picks',
    title: 'Time runs out on the pick',
    description: 'You run out of time to pick, so Hue picks for the party.',
    group: 'Before coloring',
    setup: (run) => toPickDeadline(run, 1_500),
    check: (s, me) => s.phase.kind === 'picking' && s.phase.pickerId === me,
  },
  {
    name: 'waiting',
    title: 'A friend picks',
    description: 'You joined Mo’s party. Mo is choosing the page, so you wait with Hue.',
    group: 'Before coloring',
    role: 'joiner',
    setup: (run) => {
      run.act({ type: 'join', name: '', color: '' });
      run.until((s) => phase(s) === 'picking');
    },
    check: (s, me) => s.phase.kind === 'picking' && s.phase.pickerId !== me,
  },
  {
    name: 'tour',
    title: 'The first-time tour',
    description: 'Your first coloring page: the tour offers six quick tips.',
    group: 'Before coloring',
    tour: true,
    bots: slowBots,
    setup: (run) => startColoring(run, { fills: 0 }),
    check: (s) => phase(s) === 'coloring',
  },

  // ─── Coloring ─────────────────────────────────────────────────────────────────────────────────────────────────
  {
    name: 'coloring',
    title: 'Coloring together',
    description: 'A round under way. Tap shapes to fill them; tap “I’m done” when you’re happy.',
    group: 'Coloring',
    bots: slowBots,
    setup: (run) => {
      startColoring(run);
      colorFor(run, 1 * MIN);
    },
    check: (s) => phase(s) === 'coloring',
  },
  {
    name: 'wrap-up',
    title: 'Half the party is done',
    description: 'You’re done, then Mo is: half the party, so the 2:00 wrap-up starts.',
    group: 'Coloring',
    bots: slowBots,
    setup: (run) => {
      startColoring(run, { fills: 5 });
      colorFor(run, 2.5 * MIN);
      run.act({ type: 'markDone' });
    },
    then: (run) => run.as(MO, { type: 'markDone' }),
    check: (s, me) => !!round(s)?.participants[me]?.done && !round(s)?.countdown,
  },
  {
    name: 'extra-minute',
    title: 'Need a minute?',
    description: 'The wrap-up is nearly over and you’re not done: you get one +1:00 for everyone.',
    group: 'Coloring',
    bots: slowBots,
    setup: (run) => {
      startColoring(run, { fills: 5 });
      colorFor(run, 2.5 * MIN);
      run.as(MO, { type: 'markDone' });
      run.as(PRIYA, { type: 'markDone' });
      const endsAt = round(run.state())!.countdown!.endsAt;
      colorFor(run, endsAt - RULES.extensionOfferMs - 1_500 - run.clock.now());
    },
    check: (s, me) => !!round(s)?.countdown && !round(s)?.participants[me]?.done,
  },
  {
    name: 'still-there',
    title: 'Still there?',
    description: 'You haven’t colored for 5:00, so the party checks you’re still with it.',
    group: 'Coloring',
    bots: slowBots,
    setup: (run) => {
      startColoring(run, { fills: 4 });
      run.skip(RULES.idleNudgeMs - 1_500);
    },
    check: (s, me) => round(s)?.participants[me]?.nudgedAt === null,
  },
  {
    name: 'friend-leaves',
    title: 'A friend leaves',
    description: 'Mo is done. When Priya leaves, that’s half of who’s left, so the wrap-up starts.',
    group: 'Coloring',
    bots: slowBots.slice(0, 2),
    setup: (run) => {
      startColoring(run, { fills: 4 });
      colorFor(run, 2.5 * MIN);
      run.as(MO, { type: 'markDone' });
    },
    then: (run) => run.as(PRIYA, { type: 'leave' }),
    check: (s) => phase(s) === 'coloring' && !round(s)?.countdown,
  },
  {
    name: 'reminder',
    title: 'Nobody done at 20:00',
    description: 'Twenty minutes in and nobody is done: one gentle reminder for everyone.',
    group: 'Coloring',
    bots: slowBots,
    setup: (run) => {
      startColoring(run, { fills: 2 });
      const startedAt = round(run.state())!.startedAt;
      colorFor(run, startedAt + RULES.nobodyDoneReminderMs - 1_500 - run.clock.now());
    },
    check: (s) => !!round(s) && !round(s)!.reminderShown,
  },
  {
    name: 'last-one',
    title: 'The last one coloring',
    description: 'Everyone else has left. Your “I’m done” starts the reveal.',
    group: 'Coloring',
    bots: slowBots,
    setup: (run) => {
      startColoring(run, { fills: 5 });
      colorFor(run, 1 * MIN);
      for (const id of [MO, PRIYA, SAM]) run.as(id, { type: 'leave' });
    },
    check: (s, me) => phase(s) === 'coloring' && !round(s)?.participants[me]?.done,
  },

  // ─── After the round ──────────────────────────────────────────────────────────────────────────────────────────
  {
    name: 'reveal',
    title: 'The big reveal',
    description: 'Everyone’s page, one at a time. Stickers land as your friends react; send some back.',
    group: 'After the round',
    bots: bots({ addMinuteChance: 0, reactChance: 1 }),
    setup: (run) => {
      startColoring(run, { fills: 8 });
      run.act({ type: 'markDone' });
      run.until((s) => s.players[run.me]?.location === 'reveal', { stepMs: 5_000, maxMs: 30 * MIN });
    },
    check: (s, me) => s.players[me]?.location === 'reveal',
  },
  {
    name: 'gallery',
    title: 'The gallery',
    description: 'All the pages together. Your friends head back, and the next round’s countdown starts while you look.',
    group: 'After the round',
    bots: bots({ addMinuteChance: 0, lingerInGalleryMs: 5_000 }),
    setup: (run) => {
      startColoring(run, { fills: 8 });
      run.act({ type: 'markDone' });
      run.until((s) => s.players[run.me]?.location === 'reveal', { stepMs: 5_000, maxMs: 30 * MIN });
      run.act({ type: 'seeGallery' });
      // The others head back to the lobby. Once they're all there, Mo (the next picker) starts the next round a few
      // seconds later, without you.
      run.until((s) => [MO, PRIYA, SAM].every((id) => s.players[id]?.location === 'lobby'), { stepMs: 250, maxMs: 5 * MIN });
    },
    check: (s, me) => s.players[me]?.location === 'gallery' && s.phase.kind === 'lobby' && s.phase.countdownEndsAt === null,
  },
  ...([3, 2] as const).map(
    (count): Scenario => ({
      name: `gallery-${count}`,
      title: `The gallery, ${count === 3 ? 'three' : 'two'} pages`,
      description: `A smaller party: ${count === 3 ? 'you and two friends' : 'you and one friend'}, so the gallery lays out ${count} pages.`,
      group: 'After the round',
      bots: bots({ addMinuteChance: 0, lingerInGalleryMs: 30 * MIN }).slice(0, count - 1),
      setup: (run) => {
        startColoring(run, { fills: 8 });
        run.act({ type: 'markDone' });
        run.until((s) => s.players[run.me]?.location === 'reveal', { stepMs: 5_000, maxMs: 30 * MIN });
        run.act({ type: 'seeGallery' });
      },
      check: (s, me) => s.players[me]?.location === 'gallery' && s.lastRound?.pages.length === count,
    }),
  ),
  {
    name: 'back-to-lobby',
    title: 'Back in the lobby',
    description: 'You’re back first. Friends still on the gallery show dimmed until they join you.',
    group: 'After the round',
    bots: bots({ addMinuteChance: 0 }),
    setup: (run) => {
      startColoring(run, { fills: 8 });
      run.act({ type: 'markDone' });
      run.until((s) => s.players[run.me]?.location === 'reveal', { stepMs: 5_000, maxMs: 30 * MIN });
      run.act({ type: 'seeGallery' });
      run.act({ type: 'playAgain' });
    },
    check: (s, me) => s.players[me]?.location === 'lobby' && s.players[MO]?.location !== 'lobby',
  },
  {
    name: 'waiting-for-picker',
    title: 'Waiting on the picker',
    description: 'Back in the lobby, Mo picks next but doesn’t press start. You wait on Mo, then the countdown starts on its own.',
    group: 'After the round',
    // Mo (the next picker) comes back with you but never presses start; Priya and Sam stay on the gallery, so the group
    // isn't all back either: the 60-second soft limit starts the countdown.
    bots: bots((b) => ({
      addMinuteChance: 0,
      lingerInGalleryMs: b.id === MO ? 5_000 : 30 * MIN,
      startAfterMs: b.id === MO ? 30 * MIN : undefined,
    })),
    setup: (run) => {
      startColoring(run, { fills: 8 });
      run.act({ type: 'markDone' });
      run.until((s) => s.players[run.me]?.location === 'reveal', { stepMs: 5_000, maxMs: 30 * MIN });
      run.act({ type: 'seeGallery' });
      run.act({ type: 'playAgain' });
      run.until((s) => s.players[MO]?.location === 'lobby', { stepMs: 1_000, maxMs: 5 * MIN });
      // Long enough on "Waiting for Mo..." to read it, then the countdown.
      const ph = run.state().phase;
      if (ph.kind === 'lobby' && ph.softLimitAt !== null) run.skip(ph.softLimitAt - run.clock.now() - 8_000);
    },
    check: (s, me) =>
      s.phase.kind === 'lobby' &&
      s.phase.countdownEndsAt === null &&
      s.players[me]?.location === 'lobby' &&
      s.players[MO]?.location === 'lobby' &&
      s.players[PRIYA]?.location === 'gallery' &&
      currentPicker(s) === MO,
  },
  {
    name: 'late-join',
    title: 'Joining mid-round',
    description: 'You open the link while a round is on: you wait, then watch its reveal (no stickers).',
    group: 'After the round',
    role: 'joiner',
    // Mo finishes first, which starts the wrap-up; Priya colors on; Sam doesn't come.
    bots: bots((b) => ({ colorForMs: b.id === MO ? 3 * MIN : 20 * MIN, addMinuteChance: 0, joinAfterMs: b.id === SAM ? 90 * MIN : b.joinAfterMs })),
    setup: (run) => {
      run.until((s) => phase(s) === 'coloring', { stepMs: 1_000, maxMs: 5 * MIN });
      run.act({ type: 'join', name: '', color: '' });
      // A few seconds before the wrap-up ends.
      run.until((s) => !!round(s)?.countdown, { stepMs: 5_000, maxMs: 20 * MIN });
      run.skip(round(run.state())!.countdown!.endsAt - run.clock.now() - 6_000);
    },
    check: (s, me) => phase(s) === 'coloring' && !(me in round(s)!.participants),
  },
];

export function findScenario(name: string | null): Scenario | undefined {
  return SCENARIOS.find((s) => s.name === name);
}

/** Builds the party for a scenario and skips it to its moment. */
export function startScenario(scenario: Scenario, me: Guest): StartedScenario {
  const clock = new SkippingClock();
  painted = 0;
  const party = createSimulatedParty({ me, role: scenario.role ?? 'creator', bots: scenario.bots, clock });
  const run: ScenarioRun = {
    party,
    clock,
    me: me.id,
    botCount: (scenario.bots ?? DEFAULT_BOTS).length,
    state: () => party.getState(),
    act: (command) => {
      // Joining needs your name and color; the scenario doesn't know them.
      const c = command.type === 'join' ? { ...command, name: me.name, color: me.color } : command;
      party.dispatchAs(me.id, c);
    },
    as: (id, command) => void party.dispatchAs(id, command),
    skip: (ms) => clock.skip(ms),
    until(done, { stepMs = 1_000, maxMs = 10 * MIN } = {}) {
      for (let t = 0; !done(party.getState()); t += stepMs) {
        if (t >= maxMs) throw new Error(`Scenario "${scenario.name}" never got there`);
        clock.skip(stepMs);
      }
    },
  };
  scenario.setup(run);
  return { scenario, party, clock, then: () => scenario.then?.(run) };
}
