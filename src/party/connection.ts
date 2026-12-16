import type { Command, CommandResult, PartyEvent, PartyState, PlayerId } from './types';

/**
 * The only thing screens talk to. The simulation implements it today; a network client (WebSocket or similar)
 * implements it when real multiplayer arrives, and no screen has to change.
 *
 * - `getState` and `subscribe` fit React's `useSyncExternalStore`.
 * - `send` is async because a real server answers over the network. Screens should already treat it that way.
 * - `serverNow` is the server's clock. Countdowns render against it, never against the phone's own time.
 */
export interface PartyConnection {
  readonly me: PlayerId;
  getState(): PartyState;
  subscribe(listener: () => void): () => void;
  onEvent(listener: (event: PartyEvent) => void): () => void;
  send(command: Command): Promise<CommandResult>;
  serverNow(): number;
  close(): void;
}

/** Events with a `to` field are for one player only; everything else goes to the whole party. */
export function isForPlayer(event: PartyEvent, playerId: PlayerId): boolean {
  return !('to' in event) || event.to === playerId;
}
