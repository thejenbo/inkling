import { describe, expect, it } from 'vitest';

import { pickOrder } from './crew';

const players = (...orders: number[]) => orders.map((joinOrder) => ({ id: `p${joinOrder}`, joinOrder }));
const ids = (list: { id: string }[]) => list.map((p) => p.id).join(' ');

describe('pickOrder', () => {
  it('goes by seniority before anyone has picked', () => {
    expect(ids(pickOrder(players(2, 0, 3, 1), -1))).toBe('p0 p1 p2 p3');
  });

  it('starts with whoever picks next, going round', () => {
    expect(ids(pickOrder(players(0, 1, 2, 3), 1))).toBe('p2 p3 p0 p1');
    expect(ids(pickOrder(players(0, 1, 2, 3), 3))).toBe('p0 p1 p2 p3');
  });

  it('skips past a last picker who has left', () => {
    // p2 picked last, then left; p4 took a seat.
    expect(ids(pickOrder(players(0, 1, 3, 4), 2))).toBe('p3 p4 p0 p1');
  });

  it('can start from the player picking now', () => {
    expect(ids(pickOrder(players(0, 1, 2, 3), 1, 1))).toBe('p1 p2 p3 p0');
  });
});
