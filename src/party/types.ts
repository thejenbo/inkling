import type { HueReaction, Splotch, Sticker } from './rules';

export type PlayerId = string;
export type PageId = string;
export type RegionId = string;

export type Category = 'animals' | 'plants' | 'patterns' | 'food';
export type CategoryTab = 'all' | Category;

export interface Page {
  id: PageId;
  title: string;
  /** Its tabs: one category, or more (Mirrored Folk Botanicals is plants and patterns). */
  categories: readonly Category[];
  detail: 'simple' | 'intricate';
  regionIds: readonly RegionId[];
}

/** Tagged so gradients can be added later without changing how fills are stored or sent. */
export type Fill = { type: 'solid'; color: string };

/** Someone who isn't seated yet: a new joiner, or a returning player, before they get a seat. */
export interface Guest {
  id: PlayerId;
  name: string;
  color: string;
}

export interface Player extends Guest {
  /** Seniority for the picking order. Kept on rejoin. */
  joinOrder: number;
  /** Their own splotch shape: held for them from the setup screen on, and kept on rejoin while nobody else has it. */
  splotch: Splotch;
  /** `idle` here is the between-rounds kind (10:00). Idle inside a round is tracked on the participant. */
  status: 'present' | 'left' | 'idle';
  /**
   * `round`: taking part in the current round (picking or coloring). `reveal` and `gallery`: looking at the round
   * that just ended, at their own pace. Swiping between pages happens on the phone; the server only hears when they
   * move on to the gallery.
   */
  location: 'lobby' | 'reveal' | 'gallery' | 'round';
  /** When they last reached the gallery; null while they still have a reveal to finish. */
  galleryAt: number | null;
  lastInteractionAt: number;
}

/**
 * A splotch held for someone who's opened the invite but hasn't joined yet (on the setup screen, or waiting in line),
 * so the shape they're shown stays theirs while others join.
 */
export interface SplotchHold {
  guestId: PlayerId;
  splotch: Splotch;
  /** When it lapses if their phone stops refreshing it; null (never) while they're waiting in line. */
  until: number | null;
}

/** `releasedAt` is null while the holder is in the party; otherwise the seat is held for them. */
export interface Seat {
  playerId: PlayerId;
  releasedAt: number | null;
}

export interface Participant {
  playerId: PlayerId;
  fills: Record<RegionId, Fill>;
  /** Committed done, after the phone's grace period. */
  done: boolean;
  lastActivityAt: number;
  /** When "Still coloring?" was shown; null when no nudge is waiting. */
  nudgedAt: number | null;
  /** Dropped from the active party for not answering the nudge. */
  idle: boolean;
  /** Exited the party during the round. */
  left: boolean;
}

export type WrapUpReason = { kind: 'half-done' } | { kind: 'left' | 'idle'; playerId: PlayerId };

export interface Round {
  number: number;
  pageId: PageId;
  pickedBy: PlayerId | 'hue';
  hueReason: 'timeout' | 'picker-left' | null;
  startedAt: number;
  countdown: { startedAt: number; endsAt: number; reason: WrapUpReason } | null;
  extensionUsed: boolean;
  reminderShown: boolean;
  participants: Record<PlayerId, Participant>;
}

export interface Reaction {
  from: PlayerId;
  sticker: string;
  at: number;
}

export interface CompletedRound {
  number: number;
  pageId: PageId;
  pickedBy: PlayerId | 'hue';
  endedAt: number;
  /** Everyone who took part, including players who left or went idle. Only they can react. */
  players: PlayerId[];
  /** Only pages with at least one fill, in join order. */
  pages: { playerId: PlayerId; fills: Record<RegionId, Fill> }[];
  /** Page owner → reactions. Shown on each page's reveal only; the gallery shows no counts. */
  reactions: Record<PlayerId, Reaction[]>;
  /**
   * Page owner → Hue's reaction to it, and the sticker he sends with it: random, none repeated in the reveal, the same
   * on every phone. Hue reacts first on each page, to show players how stickers work (spec: Teaching reactions).
   */
  hue: Record<PlayerId, { reaction: HueReaction; sticker: Sticker }>;
}

export type Phase =
  | {
      kind: 'lobby';
      /** The round this lobby will start. */
      round: number;
      countdownEndsAt: number | null;
      softLimitAt: number | null;
    }
  | {
      kind: 'picking';
      round: number;
      pickerId: PlayerId;
      startedAt: number;
      endsAt: number;
      tab: CategoryTab;
      previewPageId: PageId | null;
      participants: PlayerId[];
    }
  | { kind: 'coloring'; round: Round };

export interface PartyState {
  id: string;
  createdAt: number;
  status: 'open' | 'ended';
  endedReason: 'everyone-gone' | 'abandoned' | null;
  players: Record<PlayerId, Player>;
  seats: (Seat | null)[];
  /** People waiting for a seat in a full party, first come first served. */
  line: Guest[];
  /** Splotches held for people who haven't joined yet. */
  splotchHolds: SplotchHold[];
  nextJoinOrder: number;
  /** Join order of the last picker; the next picker is the next most senior player in the lobby. */
  lastPickerOrder: number;
  /** Page id → the round it was played in. */
  playedPages: Record<PageId, number>;
  lastRound: CompletedRound | null;
  lastRealActivityAt: number;
  phase: Phase;
}

export type Command =
  | { type: 'join'; name: string; color: string }
  /** From the setup screen, before joining: hold a splotch for me (or keep holding mine). */
  | { type: 'holdSplotch' }
  /** Leaving the setup screen without joining. */
  | { type: 'releaseSplotch' }
  | { type: 'leave' }
  | { type: 'leaveLine' }
  | { type: 'startRound' }
  | { type: 'seeGallery' }
  | { type: 'playAgain' }
  | { type: 'openTab'; tab: CategoryTab }
  | { type: 'previewPage'; pageId: PageId }
  | { type: 'chooseForMe' }
  | { type: 'confirmPage' }
  | { type: 'paint'; regionId: RegionId; fill: Fill | null; cause: 'fill' | 'undo' | 'redo' }
  | { type: 'changeColor' }
  | { type: 'markDone' }
  | { type: 'takeBackDone' }
  | { type: 'addMinute' }
  | { type: 'stillHere' }
  | { type: 'react'; pageOwnerId: PlayerId; sticker: string };

export type CommandResult =
  | { ok: true; outcome?: 'seated' | 'in-line' | 'already-in' | 'added' | 'already-added'; position?: number }
  | { ok: false; reason: RejectReason };

export type RejectReason =
  | 'party-ended'
  | 'not-in-party'
  | 'wrong-phase'
  | 'not-allowed'
  | 'not-the-picker'
  | 'gallery-protected'
  | 'not-enough-players'
  | 'unknown-page'
  | 'round-over'
  | 'no-offer';

/** Things clients turn into toasts and transitions. `to` marks events meant for one player only. */
export type PartyEvent =
  | { type: 'playerJoined'; playerId: PlayerId; returning: boolean }
  | { type: 'playerLeft'; playerId: PlayerId }
  | { type: 'playerIdle'; playerId: PlayerId; inRound: boolean }
  | { type: 'playerBack'; playerId: PlayerId }
  | { type: 'lineAdmitted'; playerId: PlayerId; to: PlayerId }
  | { type: 'lobbyCountdownStarted'; endsAt: number }
  | { type: 'lobbyCountdownStopped' }
  | { type: 'pickingStarted'; pickerId: PlayerId; endsAt: number }
  | { type: 'roundStarted'; round: number; pageId: PageId; pickedBy: PlayerId | 'hue'; hueReason: Round['hueReason'] }
  | { type: 'playerDone'; playerId: PlayerId; done: boolean }
  | { type: 'wrapUpStarted'; endsAt: number; reason: WrapUpReason }
  | { type: 'minuteAdded'; endsAt: number }
  | { type: 'stillColoringNudge'; playerId: PlayerId; to: PlayerId }
  | { type: 'nobodyDoneReminder' }
  | { type: 'roundEnded'; round: number; reason: 'time' | 'everyone-done' | 'nobody-active' }
  | { type: 'reaction'; pageOwnerId: PlayerId; from: PlayerId; sticker: string }
  | { type: 'partyEnded'; reason: 'everyone-gone' | 'abandoned' };
