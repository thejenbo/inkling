/**
 * Runs a whole party on this device: it plays the server (holding state, running the engine's deadlines on a
 * timer) and drives the pretend players. The person using the app gets a PartyConnection, exactly as they will
 * from a real server later.
 */
import { advance, applyCommand, createParty, nextDeadline, type EngineContext, type Step } from '../engine';
import { isForPlayer, type PartyConnection } from '../connection';
import { PLACEHOLDER_PAGES } from '../pages';
import type { Command, CommandResult, Guest, Page, PartyEvent, PartyState, PlayerId } from '../types';
import { Bot, DEFAULT_BOTS, type BotProfile } from './bots';
import { realClock, type Clock } from './clock';
import { seededRandom } from './random';

export interface SimulatedPartyOptions {
  me: Guest;
  /** `creator`: the person starts the party. `joiner`: the first bot created it and the person joins by link. */
  role: 'creator' | 'joiner';
  bots?: readonly BotProfile[];
  pages?: readonly Page[];
  clock?: Clock;
  seed?: number;
}

export interface SimulatedParty {
  connection: PartyConnection;
  /** For scenarios and tests: act as any player, bots included. */
  dispatchAs(playerId: PlayerId, command: Command): CommandResult;
  getState(): PartyState;
  dispose(): void;
}

export function createSimulatedParty(options: SimulatedPartyOptions): SimulatedParty {
  const { me, role, bots = DEFAULT_BOTS, pages = PLACEHOLDER_PAGES, clock = realClock, seed = 1 } = options;
  if (role === 'joiner' && bots.length === 0) throw new Error('A joiner needs a bot to have created the party');

  const random = seededRandom(seed);
  const creator: Guest = role === 'creator' ? me : bots[0]!;
  let state = createParty({ id: `sim-${seed}`, creator, now: clock.now() });
  const crew = bots.map((profile) => new Bot(profile, pages, seed));

  const listeners = new Set<() => void>();
  const eventListeners = new Set<(event: PartyEvent) => void>();
  let deadlineTimer: unknown = null;
  const botTimers = new Map<string, { handle: unknown; at: number; key: string }>();
  let disposed = false;

  const ctx = (): EngineContext => ({ now: clock.now(), pages, random });

  function commit(step: Step) {
    if (disposed) return;
    state = step.state;
    for (const event of step.events) for (const listener of eventListeners) listener(event);
    for (const listener of listeners) listener();
    scheduleDeadline();
    scheduleBots();
  }

  function dispatch(from: PlayerId, command: Command): CommandResult {
    const step = applyCommand(state, from, command, ctx());
    commit(step);
    return step.result;
  }

  function scheduleDeadline() {
    if (deadlineTimer !== null) clock.clearTimeout(deadlineTimer);
    deadlineTimer = null;
    const at = nextDeadline(state);
    if (at === null) return;
    deadlineTimer = clock.setTimeout(() => {
      deadlineTimer = null;
      commit(advance(state, ctx()));
    }, at - clock.now());
  }

  /** Bots act on timers, never inside a commit, so one player's action never runs in the middle of another's. */
  function scheduleBots() {
    const now = clock.now();
    for (const bot of crew) {
      const plan = bot.plan(state, now);
      const current = botTimers.get(bot.id);
      if (current && plan && current.at === plan.at && current.key === plan.key) continue;
      if (current) clock.clearTimeout(current.handle);
      botTimers.delete(bot.id);
      if (!plan) continue;
      const handle = clock.setTimeout(() => runBot(bot), plan.at - now);
      botTimers.set(bot.id, { handle, at: plan.at, key: plan.key });
    }
  }

  function runBot(bot: Bot) {
    botTimers.delete(bot.id);
    if (disposed) return;
    const now = clock.now();
    const plan = bot.plan(state, now);
    if (!plan || plan.at > now) {
      scheduleBots();
      return;
    }
    const command = plan.make();
    bot.record(plan, command, now);
    dispatch(bot.id, command);
  }

  const connection: PartyConnection = {
    me: me.id,
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onEvent(listener) {
      const filtered = (event: PartyEvent) => {
        if (isForPlayer(event, me.id)) listener(event);
      };
      eventListeners.add(filtered);
      return () => eventListeners.delete(filtered);
    },
    send: (command) => Promise.resolve(dispatch(me.id, command)),
    serverNow: () => clock.now(),
    close: () => dispose(),
  };

  function dispose() {
    disposed = true;
    if (deadlineTimer !== null) clock.clearTimeout(deadlineTimer);
    for (const { handle } of botTimers.values()) clock.clearTimeout(handle);
    botTimers.clear();
    listeners.clear();
    eventListeners.clear();
  }

  scheduleDeadline();
  scheduleBots();

  return { connection, dispatchAs: dispatch, getState: () => state, dispose };
}
