import type { PartyState, Splotch } from './party';

export interface CrewMember {
  id: string;
  name: string;
  color: string;
  /** Their own splotch shape. */
  splotch: Splotch;
}

/**
 * Players in their seats, for the top bar and the lobby, in the order they'll pick pages: by seniority (who joined
 * first), starting with whoever picks next (Jenny, 2026-12-23), so the next picker sees they're up before the round
 * starts, from the reveal on. While a page is being picked, its picker comes first. A held seat (its player left or
 * went idle) shows as open, and the open places always come last, so the first place is never open.
 */
export function seatedPlayers(state: PartyState): CrewMember[] {
  const seated = state.seats.flatMap((seat) => {
    const p = seat && seat.releasedAt === null ? state.players[seat.playerId] : undefined;
    return p ? [p] : [];
  });
  const first = state.phase.kind === 'picking' ? state.players[state.phase.pickerId]?.joinOrder : undefined;
  return pickOrder(seated, state.lastPickerOrder, first).map((p) => ({
    id: p.id,
    name: p.name,
    color: p.color,
    splotch: p.splotch,
  }));
}

/**
 * `players` by seniority (`joinOrder`), turned to start at the next picker: the first one who joined after the last
 * picker, going round to the most senior after the newest. The same rule as the engine's `currentPicker`, over
 * everyone seated rather than only those in the lobby. `startAt`, if given, is the `joinOrder` to start from instead.
 */
export function pickOrder<T extends { joinOrder: number }>(
  players: readonly T[],
  lastPickerOrder: number,
  startAt?: number,
): T[] {
  const bySeniority = [...players].sort((a, b) => a.joinOrder - b.joinOrder);
  const next =
    startAt === undefined
      ? bySeniority.findIndex((p) => p.joinOrder > lastPickerOrder)
      : bySeniority.findIndex((p) => p.joinOrder >= startAt);
  if (next <= 0) return bySeniority;
  return [...bySeniority.slice(next), ...bySeniority.slice(0, next)];
}
