/**
 * Every number the party rules depend on, in one place. Values come from the round mechanics spec unless marked
 * otherwise. Durations are in milliseconds.
 */
export const RULES = {
  maxPlayers: 4,
  minPlayersToStart: 2,

  // Coloring round (spec: Starting the wrap-up countdown, The +1:00 extension, Server rules)
  earliestWrapUpMs: 2 * 60_000,
  wrapUpMs: 2 * 60_000,
  extensionMs: 60_000,
  extensionOfferMs: 30_000,
  networkAllowanceMs: 500,

  // Idle players in a round (spec: Idle players)
  idleNudgeMs: 5 * 60_000,
  idleAnswerMs: 60_000,
  nobodyDoneReminderMs: 20 * 60_000,

  // Lobby and picking (spec: Lobby and page picking)
  lobbyCountdownMs: 10_000,
  softLimitMs: 60_000,
  protectedGalleryMs: 30_000,
  pickMs: 90_000,
  pickNudgeMs: 30_000,

  // Party lifetime (spec: When a party ends, Server rules)
  outsideRoundIdleMs: 10 * 60_000,
  abandonedMs: 60 * 60_000,

  // How long a splotch stays held for someone on the setup screen; their phone refreshes the hold while it's open.
  splotchHoldMs: 10 * 60_000,

  // Client-side only: "I'm done" stays on the phone this long before it's sent (spec: "I'm done").
  doneGraceMs: 10_000,
} as const;

/**
 * The splotch shapes. Each player has their own, kept from the setup screen through the lobby to the reveal, and
 * nobody else in the party has it while they do (Jenny, 2026-12-22). More shapes than seats, so people joining at
 * the same time as others still get one of their own.
 */
export const SPLOTCHES = ['a', 'b', 'c', 'd'] as const;
export type Splotch = (typeof SPLOTCHES)[number];

/** Figma "Reaction Stickers", in the reaction menu's order. Each player can send each one once per page. */
export const STICKERS = ['heart', 'party', 'star', 'skull'] as const;
export type Sticker = (typeof STICKERS)[number];

/** Hue's reactions on the reveal (the Rive file's four machines). Each page gets one, none repeated in a reveal. */
export const HUE_REACTIONS = ['sunglasses', 'stars', 'hearts', 'wow'] as const;
export type HueReaction = (typeof HUE_REACTIONS)[number];

/**
 * The sticker Hue sends with each reaction, to match it (Jenny, 2026-12-29): the star (it wears shades) with
 * sunglasses or star eyes, the heart with heart eyes. Wow eyes has no match, so the party face. Never the skull.
 */
export const HUE_STICKERS: Record<HueReaction, Sticker> = {
  sunglasses: 'star',
  stars: 'star',
  hearts: 'heart',
  wow: 'party',
};
