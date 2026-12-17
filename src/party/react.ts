import { useEffect, useRef, useSyncExternalStore } from 'react';

import type { PartyConnection } from './connection';
import type { PartyEvent, PartyState } from './types';

/** The party as the server last described it. Re-renders on every change. */
export function usePartyState(connection: PartyConnection): PartyState {
  return useSyncExternalStore(connection.subscribe, connection.getState);
}

/** Runs `handler` for each party event meant for this player (toasts, transitions). */
export function usePartyEvents(connection: PartyConnection, handler: (event: PartyEvent) => void) {
  const latest = useRef(handler);
  latest.current = handler;
  useEffect(() => connection.onEvent((event) => latest.current(event)), [connection]);
}
