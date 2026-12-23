import type { PartyState, Splotch } from './party';

export interface CrewMember {
  id: string;
  name: string;
  color: string;
  /** Their own splotch shape. */
  splotch: Splotch;
}

/**
 * Players in their seats, in seat order, for the top bar and the lobby. A held seat (its player left or went idle)
 * shows as open, and the open places always come last, so the first place is never open.
 */
export function seatedPlayers(state: PartyState): CrewMember[] {
  return state.seats.flatMap((seat) => {
    const p = seat && seat.releasedAt === null ? state.players[seat.playerId] : undefined;
    return p ? [{ id: p.id, name: p.name, color: p.color, splotch: p.splotch }] : [];
  });
}
