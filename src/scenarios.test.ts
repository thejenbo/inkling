import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SCENARIOS, startScenario, type StartedScenario } from './scenarios';

const me = { id: 'me', name: 'Jules', color: '#fd7e8f' };

describe('scenarios', () => {
  let started: StartedScenario | null = null;
  beforeEach(() => vi.useFakeTimers({ now: 1_000_000 }));
  afterEach(() => {
    started?.party.dispose();
    started?.clock.stop();
    started = null;
    vi.useRealTimers();
  });

  it('have unique names', () => {
    expect(new Set(SCENARIOS.map((s) => s.name)).size).toBe(SCENARIOS.length);
  });

  for (const scenario of SCENARIOS) {
    it(`"${scenario.name}" opens on its moment`, () => {
      started = startScenario(scenario, me);
      expect(scenario.check(started.party.getState(), me.id)).toBe(true);
      // The moment plays, and the party carries on without trouble.
      started.then();
      vi.advanceTimersByTime(5_000);
    });
  }

  const play = (name: string, ms = 3_000) => {
    started = startScenario(SCENARIOS.find((s) => s.name === name)!, me);
    started.then();
    vi.advanceTimersByTime(ms);
    return started.party.getState();
  };

  it('wrap-up: Mo’s done starts the countdown', () => {
    const s = play('wrap-up');
    expect(s.phase.kind === 'coloring' && s.phase.round.countdown?.reason).toEqual({ kind: 'half-done' });
  });

  it('extra-minute: the +1:00 is offered to you', () => {
    const s = play('extra-minute');
    const r = s.phase.kind === 'coloring' ? s.phase.round : null;
    expect(r && r.countdown && r.countdown.endsAt - started!.clock.now()).toBeLessThanOrEqual(30_000);
    expect(r?.extensionUsed).toBe(false);
  });

  it('still-there: you are nudged', () => {
    const s = play('still-there');
    expect(s.phase.kind === 'coloring' && s.phase.round.participants.me?.nudgedAt).not.toBeNull();
  });

  it('friend-leaves: Priya leaving starts the wrap-up', () => {
    const s = play('friend-leaves');
    expect(s.phase.kind === 'coloring' && s.phase.round.countdown?.reason).toEqual({ kind: 'left', playerId: 'bot-priya' });
  });

  it('reminder: the 20:00 reminder fires', () => {
    const s = play('reminder');
    expect(s.phase.kind === 'coloring' && s.phase.round.reminderShown).toBe(true);
  });

  it('hue-picks: Hue picks when time runs out', () => {
    const s = play('hue-picks');
    expect(s.phase.kind === 'coloring' && s.phase.round.pickedBy).toBe('hue');
  });

  it('gallery: the next round’s countdown starts while you look', () => {
    const s = play('gallery', 6_000);
    expect(s.phase.kind === 'lobby' && s.phase.countdownEndsAt).not.toBeNull();
    expect(s.players.me?.location).toBe('gallery');
  });

  it('waiting-for-picker: the picker never starts it, so the soft limit does', () => {
    const s = play('waiting-for-picker', 3_000);
    expect(s.phase.kind === 'lobby' && s.phase.countdownEndsAt).toBeNull();
    const later = play('waiting-for-picker', 12_000);
    expect(later.phase.kind === 'lobby' && later.phase.countdownEndsAt).not.toBeNull();
  });

  it('late-join: the round ends and you were never in it', () => {
    const s = play('late-join', 8_000);
    expect(s.lastRound?.players).not.toContain('me');
    expect(s.players.me?.status).toBe('present');
  });

  it('last-one: your done ends the round', () => {
    started = startScenario(SCENARIOS.find((s) => s.name === 'last-one')!, me);
    started.party.dispatchAs('me', { type: 'markDone' });
    expect(started.party.getState().players.me?.location).toBe('reveal');
  });
});
