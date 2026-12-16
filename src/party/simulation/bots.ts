/**
 * Pretend players. Each bot looks at the party state and plans its next action (join, play again, pick, paint,
 * mark done, react…), and the host sends that action through the same engine path a real phone would. Bots never
 * touch state directly, so they behave like remote players.
 *
 * Planned times are remembered per round, so re-planning after every change doesn't keep pushing actions back.
 */
import { currentPicker, galleryGateOpensAt, isMinuteOffered, lobbyPlayers } from '../engine';
import { RULES } from '../rules';
import type { Command, Guest, Page, PartyState } from '../types';
import { hashSeed, seededRandom } from './random';

export interface BotProfile extends Guest {
  /** Time after the party is created before they open the link. Ignored for the creator. */
  joinAfterMs: number;
  /** About how long they take to finish a page and tap "I'm done". */
  colorForMs: number;
  fillEveryMs: number;
  pickAfterMs: number;
  lingerInGalleryMs: number;
  /** Chance of reacting to each other player's page in the reveal, 0–1. */
  reactChance: number;
  /** Chance of tapping +1:00 when it's offered, 0–1. */
  addMinuteChance: number;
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

/** PLACEHOLDER stickers until the reaction set is designed. */
const STICKERS = ['heart', 'sparkle', 'wow', 'laugh', 'flower'];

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
          const at = Math.max(gate, this.once(`start:${ph.round}:${count}`, () => now + this.jitter(4_000)));
          return [{ at, key: `start:${ph.round}:${count}`, make: () => ({ type: 'startRound' }) }];
        }
        return [];
      }

      case 'picking': {
        if (ph.pickerId !== this.id) return [];
        if (!ph.previewPageId) {
          const at = ph.startedAt + this.once(`pick:${ph.round}`, () => this.jitter(profile.pickAfterMs));
          return [{ at, key: `pick:${ph.round}`, make: () => ({ type: 'chooseForMe' }) }];
        }
        const at = this.once(`confirm:${ph.round}`, () => now + this.jitter(2_500));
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
        const doneAt = r.startedAt + this.once(`done:${n}`, () => this.jitter(profile.colorForMs));
        if (doneAt < quietFrom) plans.push({ at: doneAt, key: `done:${n}`, make: () => ({ type: 'markDone' }) });

        if (p.nudgedAt !== null && now < quietFrom) {
          const at = p.nudgedAt + this.once(`still:${n}:${p.nudgedAt}`, () => 1_000 + this.random() * 4_000);
          plans.push({ at, key: `still:${n}:${p.nudgedAt}`, make: () => ({ type: 'stillHere' }) });
        }
        if (r.countdown && !r.extensionUsed && this.once(`wantsMinute:${n}`, () => +(this.random() < profile.addMinuteChance))) {
          const offeredAt = r.countdown.endsAt - RULES.extensionOfferMs;
          const at = Math.max(now, offeredAt + this.once(`minuteDelay:${n}`, () => 2_000 + this.random() * 18_000));
          if (at < quietFrom && (now < offeredAt || isMinuteOffered(r, this.id, now))) {
            plans.push({ at, key: `minute:${n}`, make: () => ({ type: 'addMinute' }) });
          }
        }
        return plans;
      }
    }
  }

  /** Swipes through the pages one by one, reacting to some, then moves on to the gallery. */
  private revealPlans(s: PartyState): BotPlan[] {
    const last = s.lastRound;
    if (!last) return [];
    const n = last.number;
    const slot = this.once(`slot:${n}`, () => this.jitter(6_000));
    const plans: BotPlan[] = [];
    last.pages.forEach(({ playerId: owner }, k) => {
      const key = `react:${n}:${owner}`;
      if (owner === this.id || !this.once(`wants:${key}`, () => +(this.random() < this.profile.reactChance))) return;
      const at = last.endedAt + k * slot + this.once(`delay:${key}`, () => 800 + this.random() * slot * 0.7);
      plans.push({ at, key, make: () => ({ type: 'react', pageOwnerId: owner, sticker: this.sticker() }) });
    });
    plans.push({ at: last.endedAt + last.pages.length * slot + 1_000, key: `gallery:${n}`, make: () => ({ type: 'seeGallery' }) });
    return plans;
  }

  private sticker(): string {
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

/** PLACEHOLDER cast. Colors are from the identity palette (src/identity.ts), as in the Figma lobby: green, purple, blue. */
export const DEFAULT_BOTS: readonly BotProfile[] = [
  {
    id: 'bot-mo',
    name: 'Mo',
    color: '#98ff54',
    joinAfterMs: 4_000,
    colorForMs: 5 * 60_000,
    fillEveryMs: 9_000,
    pickAfterMs: 20_000,
    lingerInGalleryMs: 20_000,
    reactChance: 0.8,
    addMinuteChance: 0.3,
  },
  {
    id: 'bot-priya',
    name: 'Priya',
    color: '#bc81fe',
    joinAfterMs: 9_000,
    colorForMs: 8 * 60_000,
    fillEveryMs: 12_000,
    pickAfterMs: 45_000,
    lingerInGalleryMs: 35_000,
    reactChance: 0.6,
    addMinuteChance: 0.6,
  },
  {
    id: 'bot-sam',
    name: 'Sam',
    color: '#80bdfe',
    joinAfterMs: 15_000,
    colorForMs: 11 * 60_000,
    fillEveryMs: 15_000,
    pickAfterMs: 70_000,
    lingerInGalleryMs: 50_000,
    reactChance: 0.5,
    addMinuteChance: 0.8,
  },
];
