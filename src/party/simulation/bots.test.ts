import { describe, expect, it } from 'vitest';

import { PAGES } from '../pages';
import type { PartyEvent } from '../types';
import { DEFAULT_BOTS, pageEffort, PERSONALITIES, randomCrew, type BotProfile } from './bots';
import { ManualClock } from './clock';
import { createSimulatedParty } from './host';
import { seededRandom } from './random';

const MIN = 60_000;
const page = (id: string) => PAGES.find((p) => p.id === id)!;

describe('pageEffort', () => {
  it('takes longer for intricate pages and pages with more shapes', () => {
    const simple = { detail: 'simple' as const, regionIds: Array.from({ length: 90 }, String) };
    expect(pageEffort({ ...simple, detail: 'intricate' })).toBeGreaterThan(pageEffort(simple));
    expect(pageEffort(page('carnival-chaos'))).toBeGreaterThan(pageEffort(page('barnyard-angels')));
    for (const p of PAGES) {
      expect(pageEffort(p)).toBeGreaterThanOrEqual(0.6);
      expect(pageEffort(p)).toBeLessThanOrEqual(2);
    }
  });
});

describe('randomCrew', () => {
  it('gives each robot its own name, color and personality, none in your color', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const crew = randomCrew(seededRandom(seed), '#98FF54');
      expect(new Set(crew.map((b) => b.name)).size).toBe(3);
      expect(new Set(crew.map((b) => b.id)).size).toBe(3);
      expect(new Set(crew.map((b) => b.color)).size).toBe(3);
      expect(crew.map((b) => b.color)).not.toContain('#98ff54');
      expect(new Set(crew.map((b) => b.reactChance)).size).toBe(3);
    }
  });

  it('varies from party to party', () => {
    const casts = new Set(Array.from({ length: 10 }, (_, i) => randomCrew(seededRandom(i + 1)).map((b) => b.name).join()));
    expect(casts.size).toBeGreaterThan(5);
  });

  it('only sometimes takes the extra minute', () => {
    for (const p of Object.values(PERSONALITIES)) {
      expect(p.addMinuteChance).toBeGreaterThanOrEqual(0.2);
      expect(p.addMinuteChance).toBeLessThanOrEqual(0.3);
    }
  });
});

/** A party where I color one shape, mark done and then watch: the robots play the round out. */
function playRound(bots: readonly BotProfile[], seed = 1) {
  const clock = new ManualClock(1_000_000);
  const sim = createSimulatedParty({ me: { id: 'me', name: 'Jenny', color: '#ffcc00' }, role: 'creator', clock, seed, bots });
  const events: { at: number; event: PartyEvent }[] = [];
  sim.dispatchAs('me', { type: 'startRound' });
  sim.connection.onEvent((event) => events.push({ at: clock.now(), event }));
  clock.advance(30_000);
  void sim.connection.send({ type: 'chooseForMe' });
  void sim.connection.send({ type: 'confirmPage' });
  void sim.connection.send({ type: 'paint', regionId: 'x', fill: { type: 'solid', color: 'red' }, cause: 'fill' });
  void sim.connection.send({ type: 'markDone' });
  clock.advance(30 * MIN);
  sim.dispose();
  return { state: sim.getState(), events };
}

describe('robots in the reveal', () => {
  it('put a sticker on the first page within a few seconds, and on every page', () => {
    for (const seed of [1, 2, 3]) {
      const { state } = playRound(DEFAULT_BOTS, seed);
      const last = state.lastRound!;
      expect(last.pages.length).toBeGreaterThan(1);
      for (const { playerId } of last.pages) {
        const fromBots = last.reactions[playerId]!.filter((r) => r.from.startsWith('bot-'));
        expect(fromBots.length).toBeGreaterThan(0);
      }
      const first = last.reactions[last.pages[0]!.playerId]!.map((r) => r.at - last.endedAt);
      expect(Math.min(...first)).toBeLessThan(3_500);
    }
  });
});

describe('robots and the extra minute', () => {
  const minutes = (bots: readonly BotProfile[]) =>
    [1, 2, 3, 4].flatMap((seed) => playRound(bots, seed).events.filter((e) => e.event.type === 'minuteAdded'));

  it('usually leave it alone', () => {
    const rounds = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => playRound(DEFAULT_BOTS, seed).events.some((e) => e.event.type === 'minuteAdded'));
    expect(rounds.filter(Boolean).length).toBeLessThan(rounds.length);
  });

  it('do take it, if they want it, when they are far from done', () => {
    const farFromDone = DEFAULT_BOTS.map((b) => ({ ...b, addMinuteChance: 1, colorForMs: 20 * MIN }));
    expect(minutes(farFromDone).length).toBeGreaterThan(0);
  });
});

describe('robots picking', () => {
  it('pick at different speeds, but always before the pick runs out', () => {
    const speeds = Object.values(PERSONALITIES).map((p) => p.pickAfterMs);
    expect(new Set(speeds).size).toBe(speeds.length);
    // Even a robot set to take far too long picks in time: Hue picks only in the scenario that makes it.
    const dawdlers = DEFAULT_BOTS.map((b) => ({ ...b, pickAfterMs: 10 * MIN }));
    for (const seed of [1, 2, 3]) {
      const clock = new ManualClock(1_000_000);
      const sim = createSimulatedParty({ me: { id: 'me', name: 'Jenny', color: '#ffcc00' }, role: 'joiner', clock, seed, bots: dawdlers });
      const picks: string[] = [];
      sim.connection.onEvent((e) => {
        if (e.type === 'roundStarted') picks.push(e.pickedBy);
      });
      void sim.connection.send({ type: 'join', name: 'Jenny', color: '#ffcc00' });
      clock.advance(5 * MIN);
      sim.dispose();
      expect(picks.length).toBeGreaterThan(0);
      expect(picks).not.toContain('hue');
    }
  });
});
