/**
 * Pretend players. Each bot looks at the party state and plans its next action (join, play again, pick, paint,
 * mark done, react…), and the host sends that action through the same engine path a real phone would. Bots never
 * touch state directly, so they behave like remote players.
 *
 * Planned times are remembered per round, so re-planning after every change doesn't keep pushing actions back.
 */
import { currentPicker, galleryGateOpensAt, isMinuteOffered, lobbyPlayers } from '../engine';
import { IDENTITY_COLORS } from '../../identity';
import { RULES, STICKERS, type Sticker } from '../rules';
import type { Command, Guest, Page, PartyState } from '../types';
import { hashSeed, seededRandom } from './random';

export interface BotProfile extends Guest {
  /** Time after the party is created before they open the link. Ignored for the creator. */
  joinAfterMs: number;
  /**
   * About how long they take to finish an average page and tap "I'm done". Intricate pages and pages with more shapes
   * take longer, simple ones less (see `pageEffort`), and each round varies a little.
   */
  colorForMs: number;
  fillEveryMs: number;
  pickAfterMs: number;
  lingerInGalleryMs: number;
  /** Chance of reacting to each other player's page in the reveal, 0–1. */
  reactChance: number;
  /** Chance, each round, of tapping +1:00 when it's offered, 0–1. Only if they're still well short of done. */
  addMinuteChance: number;
  /** As the picker in the lobby, about how long they wait before pressing start. @default 4 s */
  startAfterMs?: number;
  /** Exit the party this far into the given round. */
  leave?: { round: number; afterMs: number };
  /** Stop coloring this far into the given round and ignore "Still coloring?", so they go idle. */
  goQuiet?: { round: number; afterMs: number };
}

export interface BotPlan {
  at: number;
  /** Unique per intended action; an action is attempted once even if the server rejects it. */
  key: string;
  make: () => Command;
}


export class Bot {
  readonly id: string;
  private random: () => number;
  private memo = new Map<string, number>();
  private attempted = new Set<string>();
  private fillCount = new Map<number, number>();
  private lastFillAt = new Map<number, number>();

  constructor(
    readonly profile: BotProfile,
    private pages: readonly Page[],
    seed: number,
    /** Every bot in the party, this one included: they take turns being the first to react to a page. */
    private crewIds: readonly string[] = [profile.id],
  ) {
    this.id = profile.id;
    this.random = seededRandom(hashSeed(profile.id) ^ seed);
  }

  /** The next thing this bot means to do, or null if it's waiting on others. */
  plan(s: PartyState, now: number): BotPlan | null {
    const plans = this.candidates(s, now).filter((p) => !this.attempted.has(p.key));
    plans.sort((a, b) => a.at - b.at);
    return plans[0] ?? null;
  }

  /** Called when the host carries out a plan, whether or not the server accepts it. */
  record(plan: BotPlan, command: Command, now: number) {
    this.attempted.add(plan.key);
    if (command.type === 'paint') {
      const round = Number(plan.key.split(':')[1]);
      this.fillCount.set(round, (this.fillCount.get(round) ?? 0) + 1);
      this.lastFillAt.set(round, now);
    }
  }

  private candidates(s: PartyState, now: number): BotPlan[] {
    const { profile } = this;
    if (s.status === 'ended') return [];
    const me = s.players[this.id];

    if (!me) {
      if (s.line.some((g) => g.id === this.id)) return [];
      const join: Command = { type: 'join', name: profile.name, color: profile.color };
      return [{ at: s.createdAt + profile.joinAfterMs, key: 'join', make: () => join }];
    }
    if (me.status !== 'present') return [];

    // The reveal and the gallery go at each player's own pace, whatever the party is doing.
    if (me.location === 'reveal') return this.revealPlans(s);
    if (me.location === 'gallery') {
      const n = s.lastRound?.number ?? 0;
      const at = (me.galleryAt ?? now) + this.once(`linger:${n}`, () => this.jitter(profile.lingerInGalleryMs));
      return [{ at, key: `again:${n}`, make: () => ({ type: 'playAgain' }) }];
    }

    const ph = s.phase;
    switch (ph.kind) {
      case 'lobby': {
        const count = lobbyPlayers(s).length;
        const gate = galleryGateOpensAt(s);
        if (currentPicker(s) === this.id && ph.countdownEndsAt === null && count >= RULES.minPlayersToStart && gate !== null) {
          const at = Math.max(gate, this.once(`start:${ph.round}:${count}`, () => now + this.jitter(profile.startAfterMs ?? 4_000)));
          return [{ at, key: `start:${ph.round}:${count}`, make: () => ({ type: 'startRound' }) }];
        }
        return [];
      }

      case 'picking': {
        if (ph.pickerId !== this.id) return [];
        // Robots always pick in time: Hue picks for a robot only in a scenario that makes it (playtest, 2026-12-30).
        if (!ph.previewPageId) {
          const planned = ph.startedAt + this.once(`pick:${ph.round}`, () => this.jitter(profile.pickAfterMs));
          const at = Math.min(planned, ph.endsAt - PICK_MARGIN_MS);
          return [{ at, key: `pick:${ph.round}`, make: () => ({ type: 'chooseForMe' }) }];
        }
        const at = Math.min(this.once(`confirm:${ph.round}`, () => now + this.jitter(2_500)), ph.endsAt - PICK_MARGIN_MS / 2);
        return [{ at, key: `confirm:${ph.round}`, make: () => ({ type: 'confirmPage' }) }];
      }

      case 'coloring': {
        const r = ph.round;
        const p = r.participants[this.id];
        if (!p || p.left) return [];
        const n = r.number;
        const plans: BotPlan[] = [];

        if (profile.leave?.round === n) {
          plans.push({ at: r.startedAt + profile.leave.afterMs, key: `leave:${n}`, make: () => ({ type: 'leave' }) });
        }
        const quietFrom = profile.goQuiet?.round === n ? r.startedAt + profile.goQuiet.afterMs : Infinity;
        if (p.done) return plans;

        const fills = this.fillCount.get(n) ?? 0;
        const fillAt = this.once(`fill:${n}:${fills}`, () => (this.lastFillAt.get(n) ?? r.startedAt) + this.jitter(profile.fillEveryMs));
        if (fillAt < quietFrom) {
          plans.push({ at: fillAt, key: `fill:${n}:${fills}`, make: () => this.paint(r.pageId, fills) });
        }
        const page = this.pages.find((pg) => pg.id === r.pageId);
        const doneAt = r.startedAt + this.once(`done:${n}`, () => this.jitter(profile.colorForMs * pageEffort(page)));
        if (doneAt < quietFrom) plans.push({ at: doneAt, key: `done:${n}`, make: () => ({ type: 'markDone' }) });

        if (p.nudgedAt !== null && now < quietFrom) {
          const at = p.nudgedAt + this.once(`still:${n}:${p.nudgedAt}`, () => 1_000 + this.random() * 4_000);
          plans.push({ at, key: `still:${n}:${p.nudgedAt}`, make: () => ({ type: 'stillHere' }) });
        }
        // Only sometimes, and only if they're still far from done when time runs short (playtest 2026-12-29: every
        // robot taking the minute every round made rounds drag).
        const offeredAt = r.countdown ? r.countdown.endsAt - RULES.extensionOfferMs : Infinity;
        if (
          r.countdown &&
          !r.extensionUsed &&
          doneAt - offeredAt > FAR_FROM_DONE_MS &&
          this.once(`wantsMinute:${n}`, () => +(this.random() < profile.addMinuteChance))
        ) {
          const at = Math.max(now, offeredAt + this.once(`minuteDelay:${n}`, () => 2_000 + this.random() * 18_000));
          if (at < quietFrom && (now < offeredAt || isMinuteOffered(r, this.id, now))) {
            plans.push({ at, key: `minute:${n}`, make: () => ({ type: 'addMinute' }) });
          }
        }
        return plans;
      }
    }
  }

  /**
   * Swipes through the pages one by one, reacting to some, then moves on to the gallery. On each page one bot (they
   * take turns) reacts early, a second or two after Hue, so every page gets a sticker while you're still on it.
   */
  private revealPlans(s: PartyState): BotPlan[] {
    const last = s.lastRound;
    if (!last) return [];
    const n = last.number;
    const slot = this.once(`slot:${n}`, () => this.jitter(6_000));
    const plans: BotPlan[] = [];
    last.pages.forEach(({ playerId: owner }, k) => {
      const key = `react:${n}:${owner}`;
      if (owner === this.id) return;
      const reactors = this.crewIds.filter((id) => id !== owner && last.players.includes(id) && s.players[id]?.status === 'present');
      const first = reactors.length > 0 && reactors[(k + n) % reactors.length] === this.id;
      if (!first && !this.once(`wants:${key}`, () => +(this.random() < this.profile.reactChance))) return;
      const delay = first
        ? this.once(`early:${key}`, () => 1_800 + this.random() * 1_200)
        : this.once(`delay:${key}`, () => 3_500 + this.random() * slot * 0.6);
      const at = last.endedAt + k * slot + delay;
      plans.push({ at, key, make: () => ({ type: 'react', pageOwnerId: owner, sticker: this.sticker() }) });
    });
    plans.push({ at: last.endedAt + last.pages.length * slot + 1_000, key: `gallery:${n}`, make: () => ({ type: 'seeGallery' }) });
    return plans;
  }

  private sticker(): Sticker {
    return STICKERS[Math.floor(this.random() * STICKERS.length)]!;
  }

  private paint(pageId: string, fillIndex: number): Command {
    const regions = this.pages.find((p) => p.id === pageId)?.regionIds ?? [`${pageId}-r1`];
    const regionId = regions[fillIndex % regions.length]!;
    const color = `hsl(${Math.round(this.random() * 360)} ${Math.round(40 + this.random() * 50)}% ${Math.round(35 + this.random() * 45)}%)`;
    return { type: 'paint', regionId, fill: { type: 'solid', color }, cause: 'fill' };
  }

  private once(key: string, make: () => number): number {
    let value = this.memo.get(key);
    if (value === undefined) {
      value = make();
      this.memo.set(key, value);
    }
    return value;
  }

  private jitter(ms: number): number {
    return ms * (0.75 + this.random() * 0.5);
  }
}

/** A robot picker has chosen a page by this long before the pick runs out, and confirmed it by half of it. */
const PICK_MARGIN_MS = 8_000;

/** How far from done a bot must still be, when +1:00 is offered, to want it. */
const FAR_FROM_DONE_MS = 60_000;

/**
 * How much work a page is, about 1 for an average one: intricate pages take longer than simple ones, and more shapes
 * take longer (Carnival Chaos's 196 about half again as long as a 90-shape page). 0.6–2.
 */
export function pageEffort(page: Pick<Page, 'detail' | 'regionIds'> | undefined): number {
  if (!page) return 1;
  const detail = page.detail === 'intricate' ? 1.15 : 0.85;
  const shapes = Math.sqrt(page.regionIds.length / 90);
  return Math.min(2, Math.max(0.6, detail * shapes));
}

type Personality = Omit<BotProfile, 'id' | 'name' | 'color' | 'joinAfterMs' | 'leave' | 'goQuiet'>;

/** Loose personalities, so the robots don't all play alike (playtest 2026-12-29). */
export const PERSONALITIES = {
  /** Done first, picks in seconds, doesn't hang around. */
  speedy: { colorForMs: 4 * 60_000, fillEveryMs: 7_000, pickAfterMs: 8_000, lingerInGalleryMs: 15_000, reactChance: 0.7, addMinuteChance: 0.2 },
  /** Takes their time over every shape, and over picking (but picks in time). */
  careful: { colorForMs: 10 * 60_000, fillEveryMs: 16_000, pickAfterMs: 40_000, lingerInGalleryMs: 50_000, reactChance: 0.5, addMinuteChance: 0.3 },
  /** Stickers everything. */
  cheerleader: { colorForMs: 7 * 60_000, fillEveryMs: 11_000, pickAfterMs: 18_000, lingerInGalleryMs: 40_000, reactChance: 0.95, addMinuteChance: 0.25 },
  /** Colors along, rarely reacts. */
  quiet: { colorForMs: 8 * 60_000, fillEveryMs: 13_000, pickAfterMs: 28_000, lingerInGalleryMs: 25_000, reactChance: 0.25, addMinuteChance: 0.25 },
} satisfies Record<string, Personality>;

const JOIN_AFTER_MS = [4_000, 9_000, 15_000];

/**
 * PLACEHOLDER cast, the same every time, for the scenarios (?scenario=), which count on who's who. Colors are from the
 * identity palette (src/identity.ts), as in the Figma lobby: green, purple, blue.
 */
export const DEFAULT_BOTS: readonly BotProfile[] = [
  { id: 'bot-mo', name: 'Mo', color: '#98ff54', joinAfterMs: JOIN_AFTER_MS[0]!, ...PERSONALITIES.speedy },
  { id: 'bot-priya', name: 'Priya', color: '#bc81fe', joinAfterMs: JOIN_AFTER_MS[1]!, ...PERSONALITIES.cheerleader },
  { id: 'bot-sam', name: 'Sam', color: '#80bdfe', joinAfterMs: JOIN_AFTER_MS[2]!, ...PERSONALITIES.careful },
];

const NAMES = ['Mo', 'Priya', 'Sam', 'Jules', 'Ana', 'Kai', 'Noor', 'Theo', 'Rosa', 'Ben', 'Lu', 'Dev', 'Ines', 'Omar'];

/**
 * A fresh cast for a real party: three robots with different names, colors and personalities each time. Their colors
 * avoid yours (`avoidColor`) and each other's.
 */
export function randomCrew(random: () => number, avoidColor?: string): BotProfile[] {
  const names = shuffle([...NAMES], random);
  const colors = shuffle(IDENTITY_COLORS.map((c) => c.value).filter((c) => c.toLowerCase() !== avoidColor?.toLowerCase()), random);
  const personalities = shuffle(Object.values(PERSONALITIES), random);
  return JOIN_AFTER_MS.map((joinAfterMs, i) => ({
    id: `bot-${names[i]!.toLowerCase()}`,
    name: names[i]!,
    color: colors[i]!,
    joinAfterMs,
    ...personalities[i]!,
  }));
}

function shuffle<T>(items: T[], random: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}
