import { describe, expect, it } from 'vitest';

import type { PartyEvent } from '../types';
import { ManualClock } from './clock';
import { createSimulatedParty } from './host';

const MIN = 60_000;

function run(seed: number) {
  const clock = new ManualClock(1_000_000);
  const sim = createSimulatedParty({ me: { id: 'me', name: 'Jenny', color: '#ffcc00' }, role: 'creator', clock, seed });
  const events: PartyEvent[] = [];
  sim.connection.onEvent((e) => events.push(e));

  // The pretend players join on their own.
  clock.advance(30_000);
  expect(Object.keys(sim.getState().players)).toHaveLength(4);
  // Four in the lobby starts the countdown by itself; I'm the creator, so I pick.
  clock.advance(10_000);
  expect(sim.getState().phase.kind).toBe('picking');
  void sim.connection.send({ type: 'chooseForMe' });
  void sim.connection.send({ type: 'confirmPage' });
  void sim.connection.send({ type: 'paint', regionId: 'x', fill: { type: 'solid', color: 'red' }, cause: 'fill' });
  void sim.connection.send({ type: 'markDone' });

  // I look through the reveal myself, then head back for another round.
  clock.advance(12 * MIN);
  expect(sim.getState().players.me?.location).toBe('reveal');
  void sim.connection.send({ type: 'seeGallery' });
  void sim.connection.send({ type: 'playAgain' });
  clock.advance(8 * MIN);
  sim.dispose();
  return { state: sim.getState(), events };
}

describe('simulated party', () => {
  it('plays a full round with pretend players: wrap-up, reveal with reactions, next round', () => {
    const { events } = run(1);
    const types = events.map((e) => e.type);
    for (const t of ['roundStarted', 'wrapUpStarted', 'roundEnded', 'reaction'] as const) {
      expect(types).toContain(t);
    }
    // Round 2 got going: the next picker (the second player to join) picked.
    const picks = events.filter((e) => e.type === 'pickingStarted');
    expect(picks.length).toBeGreaterThanOrEqual(2);
    expect(picks[1]).toMatchObject({ pickerId: 'bot-mo' });
  });

  it('plays out the same way for the same seed', () => {
    expect(run(3).events).toEqual(run(3).events);
  });
});
