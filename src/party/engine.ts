/**
 * The party's referee: every rule from the round mechanics spec that the server owns (the clock, the count, the
 * cutoff, seats, picking). It's written as pure functions over plain data so the same code can run inside the
 * on-device simulation now and inside a real server later:
 *
 * - `applyCommand` handles one command from one player.
 * - `advance` handles the passage of time (countdowns, nudges, idle players).
 * - `nextDeadline` says when time next matters, so the host knows when to call `advance`.
 *
 * Time and randomness come in through the context, never from globals, which keeps every rule testable.
 */
import { HUE_STICKERS, RULES, type Splotch, SPLOTCHES, STICKERS } from './rules';
import { revealReactions } from './revealReactions';
import type {
  CategoryTab,
  Command,
  CommandResult,
  Guest,
  Page,
  PageId,
  Participant,
  PartyEvent,
  PartyState,
  Phase,
  Player,
  PlayerId,
  Round,
  WrapUpReason,
} from './types';

export interface EngineContext {
  now: number;
  pages: readonly Page[];
  /** Returns a number in [0, 1), like Math.random. */
  random: () => number;
}

export interface Step {
  state: PartyState;
  events: PartyEvent[];
}

interface Draft {
  s: PartyState;
  events: PartyEvent[];
  ctx: EngineContext;
  /** The moment being processed. Runs behind ctx.now while catching up on deadlines that passed. */
  now: number;
}

type Phases<K extends Phase['kind']> = Extract<Phase, { kind: K }>;

// ─── Creating a party ────────────────────────────────────────────────────────────────────────────────────────────

export function createParty(args: { id: string; creator: Guest; now: number }): PartyState {
  const { id, creator, now } = args;
  return {
    id,
    createdAt: now,
    status: 'open',
    endedReason: null,
    players: {
      [creator.id]: {
        ...creator,
        joinOrder: 0,
        splotch: SPLOTCHES[0],
        status: 'present',
        location: 'lobby',
        galleryAt: null,
        lastInteractionAt: now,
      },
    },
    seats: [{ playerId: creator.id, releasedAt: null }, ...Array<null>(RULES.maxPlayers - 1).fill(null)],
    line: [],
    splotchHolds: [],
    nextJoinOrder: 1,
    lastPickerOrder: -1,
    playedPages: {},
    lastRound: null,
    lastRealActivityAt: now,
    phase: lobbyPhase(1),
  };
}

function lobbyPhase(round: number): Phases<'lobby'> {
  return { kind: 'lobby', round, countdownEndsAt: null, softLimitAt: null };
}

// ─── Public entry points ─────────────────────────────────────────────────────────────────────────────────────────

export function advance(state: PartyState, ctx: EngineContext): Step {
  const d = draft(state, ctx);
  catchUp(d);
  return { state: d.s, events: d.events };
}

export function applyCommand(
  state: PartyState,
  from: PlayerId,
  command: Command,
  ctx: EngineContext,
): Step & { result: CommandResult } {
  const d = draft(state, ctx);
  catchUp(d);
  const result = handle(d, from, command);
  if (result.ok) settle(d);
  return { state: d.s, events: d.events, result };
}

/** The earliest future moment at which `advance` would change something, or null if only a command can. */
export function nextDeadline(s: PartyState): number | null {
  if (s.status === 'ended') return null;
  const times: number[] = [s.lastRealActivityAt + RULES.abandonedMs];
  for (const h of s.splotchHolds) if (h.until !== null) times.push(h.until);

  for (const p of Object.values(s.players)) {
    if (canGoIdleOutsideRound(s, p)) times.push(p.lastInteractionAt + RULES.outsideRoundIdleMs);
  }

  const ph = s.phase;
  switch (ph.kind) {
    case 'lobby':
      if (ph.countdownEndsAt !== null) times.push(ph.countdownEndsAt);
      else if (ph.softLimitAt !== null && lobbyPlayers(s).length >= RULES.minPlayersToStart) {
        const gate = galleryGateOpensAt(s);
        if (gate !== null) times.push(Math.max(ph.softLimitAt, gate));
      }
      break;
    case 'picking':
      times.push(ph.endsAt);
      break;
    case 'coloring': {
      const r = ph.round;
      for (const p of activeParticipants(r)) {
        if (p.done) continue;
        times.push(p.nudgedAt !== null ? p.nudgedAt + RULES.idleAnswerMs : p.lastActivityAt + RULES.idleNudgeMs);
      }
      if (!r.reminderShown && !anyoneDone(r)) times.push(r.startedAt + RULES.nobodyDoneReminderMs);
      if (r.countdown) times.push(r.countdown.endsAt + RULES.networkAllowanceMs);
      else if (halfDone(r)) times.push(r.startedAt + RULES.earliestWrapUpMs);
      break;
    }
  }
  return Math.min(...times);
}

// ─── Derived facts (exported for clients and tests) ──────────────────────────────────────────────────────────────

export function lobbyPlayers(s: PartyState): Player[] {
  return Object.values(s.players)
    .filter((p) => p.status === 'present' && p.location === 'lobby')
    .sort((a, b) => a.joinOrder - b.joinOrder);
}

/** Who holds the start button: the next most senior player in the lobby after the last picker. */
export function currentPicker(s: PartyState): PlayerId | null {
  if (s.phase.kind === 'picking') return s.phase.pickerId;
  const lobby = lobbyPlayers(s);
  return (lobby.find((p) => p.joinOrder > s.lastPickerOrder) ?? lobby[0])?.id ?? null;
}

/**
 * When the next round may start, as far as the last round's players are concerned: each gets their reveal plus 30 s
 * on the gallery. Null while anyone is still in their reveal (going idle after 10:00 releases them).
 */
export function galleryGateOpensAt(s: PartyState): number | null {
  let opensAt = -Infinity;
  for (const id of s.lastRound?.players ?? []) {
    const p = s.players[id];
    if (!p || p.status !== 'present') continue;
    if (p.location === 'reveal') return null;
    if (p.location === 'gallery' && p.galleryAt !== null) opensAt = Math.max(opensAt, p.galleryAt + RULES.protectedGalleryMs);
  }
  return opensAt;
}

/** Players still in the round and not idle. Idle players and players who left don't count. */
export function activeParticipants(r: Round): Participant[] {
  return Object.values(r.participants).filter((p) => !p.idle && !p.left);
}

function anyoneDone(r: Round): boolean {
  return Object.values(r.participants).some((p) => p.done);
}

/** Half the active party, rounded up: 1 of 1, 1 of 2, 2 of 3, 2 of 4. */
function halfDone(r: Round): boolean {
  const active = activeParticipants(r);
  return active.length > 0 && active.filter((p) => p.done).length >= Math.ceil(active.length / 2);
}

/** Whether the +1:00 offer is showing for this player right now. */
export function isMinuteOffered(r: Round, playerId: PlayerId, now: number): boolean {
  const p = r.participants[playerId];
  if (!p || p.done || p.idle || p.left || !r.countdown || r.extensionUsed) return false;
  return now >= r.countdown.endsAt - RULES.extensionOfferMs && now < r.countdown.endsAt + RULES.networkAllowanceMs;
}

// ─── Time ────────────────────────────────────────────────────────────────────────────────────────────────────────

function draft(state: PartyState, ctx: EngineContext): Draft {
  return { s: structuredClone(state), events: [], ctx, now: ctx.now };
}

/** Fires every deadline up to ctx.now in order, each at its own moment, so nothing depends on how often we tick. */
function catchUp(d: Draft) {
  const target = d.ctx.now;
  for (let guard = 0; guard < 10_000; guard++) {
    const next = nextDeadline(d.s);
    if (next === null || next > target) break;
    d.now = next;
    fire(d);
  }
  d.now = target;
}

function fire(d: Draft) {
  const { s, now } = d;
  s.splotchHolds = s.splotchHolds.filter((h) => h.until === null || h.until > now);
  if (now >= s.lastRealActivityAt + RULES.abandonedMs) {
    endParty(d, 'abandoned');
    return;
  }

  for (const p of Object.values(s.players)) {
    if (canGoIdleOutsideRound(s, p) && now >= p.lastInteractionAt + RULES.outsideRoundIdleMs) {
      p.status = 'idle';
      releaseSeat(d, p.id);
      d.events.push({ type: 'playerIdle', playerId: p.id, inRound: false });
    }
  }
  if (checkPartyEnd(d)) return;

  const ph = s.phase;
  switch (ph.kind) {
    case 'lobby':
      if (ph.countdownEndsAt !== null && now >= ph.countdownEndsAt) startPicking(d);
      break;
    case 'picking':
      if (now >= ph.endsAt) huePicks(d, 'timeout');
      break;
    case 'coloring':
      fireColoring(d, ph.round);
      break;
  }
  settle(d);
}

function fireColoring(d: Draft, r: Round) {
  const { now } = d;
  if (r.countdown && now >= r.countdown.endsAt + RULES.networkAllowanceMs) {
    endRound(d, 'time');
    return;
  }
  for (const p of activeParticipants(r)) {
    if (p.done) continue;
    if (p.nudgedAt === null && now >= p.lastActivityAt + RULES.idleNudgeMs) {
      p.nudgedAt = now;
      d.events.push({ type: 'stillColoringNudge', playerId: p.playerId, to: p.playerId });
    } else if (p.nudgedAt !== null && now >= p.nudgedAt + RULES.idleAnswerMs) {
      p.idle = true;
      p.nudgedAt = null;
      d.events.push({ type: 'playerIdle', playerId: p.playerId, inRound: true });
      if (recheckRound(d, { kind: 'idle', playerId: p.playerId })) return;
    }
  }
  if (!r.reminderShown && !anyoneDone(r) && now >= r.startedAt + RULES.nobodyDoneReminderMs) {
    r.reminderShown = true;
    d.events.push({ type: 'nobodyDoneReminder' });
  }
  recheckRound(d, { kind: 'half-done' });
}

/**
 * Idle between rounds: 10:00 without interaction in the reveal, on the gallery or in the lobby. Players waiting in
 * the lobby while a round they're not in is running aren't timed out, since waiting is all they can do (logged in
 * docs/discrepancies.md).
 */
function canGoIdleOutsideRound(s: PartyState, p: Player): boolean {
  if (p.status !== 'present') return false;
  if (p.location === 'reveal' || p.location === 'gallery') return true;
  return p.location === 'lobby' && s.phase.kind === 'lobby';
}

// ─── Commands ────────────────────────────────────────────────────────────────────────────────────────────────────

const ok: CommandResult = { ok: true };
const reject = (reason: Extract<CommandResult, { ok: false }>['reason']): CommandResult => ({ ok: false, reason });

function handle(d: Draft, from: PlayerId, c: Command): CommandResult {
  const { s } = d;
  if (s.status === 'ended') return reject('party-ended');

  if (c.type === 'join') return join(d, { id: from, name: c.name, color: c.color });
  if (c.type === 'holdSplotch') {
    holdSplotch(d, from);
    return ok;
  }
  if (c.type === 'releaseSplotch') {
    if (!s.line.some((g) => g.id === from)) s.splotchHolds = s.splotchHolds.filter((h) => h.guestId !== from);
    return ok;
  }
  if (c.type === 'leaveLine') {
    s.line = s.line.filter((g) => g.id !== from);
    s.splotchHolds = s.splotchHolds.filter((h) => h.guestId !== from);
    return ok;
  }

  const player = s.players[from];
  if (!player || player.status !== 'present') return reject('not-in-party');
  player.lastInteractionAt = d.now;
  s.lastRealActivityAt = d.now;

  switch (c.type) {
    case 'leave':
      leave(d, player);
      return ok;
    case 'seeGallery':
      if (player.location !== 'reveal') return reject('wrong-phase');
      player.location = 'gallery';
      player.galleryAt = d.now;
      return ok;
    case 'playAgain':
      if (player.location !== 'gallery') return reject('wrong-phase');
      player.location = 'lobby';
      return ok;
    case 'startRound':
      return startRound(d, from);
    case 'openTab':
    case 'previewPage':
    case 'chooseForMe':
    case 'confirmPage':
      return pickingCommand(d, from, c);
    case 'paint':
    case 'changeColor':
    case 'markDone':
    case 'takeBackDone':
    case 'addMinute':
    case 'stillHere':
      return coloringCommand(d, from, c);
    case 'react':
      return react(d, from, c.pageOwnerId, c.sticker);
  }
}

function join(d: Draft, guest: Guest): CommandResult {
  const { s } = d;
  const existing = s.players[guest.id];
  if (existing?.status === 'present') return { ok: true, outcome: 'already-in' };

  const queued = s.line.findIndex((g) => g.id === guest.id);
  if (queued >= 0) return { ok: true, outcome: 'in-line', position: queued + 1 };

  s.lastRealActivityAt = d.now;

  // A returning player gets their own seat back if it's still held for them.
  const ownSeat = existing ? s.seats.findIndex((seat) => seat?.playerId === guest.id) : -1;
  // Anyone else goes behind people already waiting, so nobody jumps the line.
  const seat = ownSeat >= 0 ? ownSeat : s.line.length === 0 ? findAvailableSeat(s) : -1;
  if (seat < 0) {
    s.line.push(guest);
    // Their splotch stays theirs while they wait.
    holdSplotch(d, guest.id);
    return { ok: true, outcome: 'in-line', position: s.line.length };
  }
  seatPlayer(d, guest, seat);
  return { ok: true, outcome: 'seated' };
}

/** Hold a splotch for someone who hasn't joined yet, or keep holding theirs. Seated players already have one. */
function holdSplotch(d: Draft, guestId: PlayerId) {
  const { s, now } = d;
  if (s.seats.some((seat) => seat?.playerId === guestId && seat.releasedAt === null)) return;
  const until = s.line.some((g) => g.id === guestId) ? null : now + RULES.splotchHoldMs;
  const hold = s.splotchHolds.find((h) => h.guestId === guestId);
  if (!hold) s.splotchHolds.push({ guestId, splotch: freeSplotch(s, guestId), until });
  else if (hold.until !== null) hold.until = until === null ? null : Math.max(hold.until, until);
}

/**
 * Splotches someone else has: players with a seat (in the party, or held for them to come back to) and holds for
 * people about to join.
 */
function splotchesInUse(s: PartyState, except: PlayerId): Set<Splotch> {
  const used = new Set<Splotch>();
  for (const seat of s.seats) {
    if (seat && seat.playerId !== except) used.add(s.players[seat.playerId]!.splotch);
  }
  for (const h of s.splotchHolds) if (h.guestId !== except) used.add(h.splotch);
  return used;
}

/**
 * The first splotch nobody else has. If every shape is taken (more people joining at once than there are shapes),
 * one that no seated player has, so nobody shares a shape in the lobby; failing that, the first.
 */
function freeSplotch(s: PartyState, forId: PlayerId): Splotch {
  const used = splotchesInUse(s, forId);
  const free = SPLOTCHES.find((x) => !used.has(x));
  if (free) return free;
  const seated = new Set(s.seats.flatMap((seat) => (seat && seat.playerId !== forId ? [s.players[seat.playerId]!.splotch] : [])));
  return SPLOTCHES.find((x) => !seated.has(x)) ?? SPLOTCHES[0];
}

/**
 * A never-used seat first, then held seats, longest-held first. A seat given up during the current round stays with
 * its player until the round ends, so they can come straight back in.
 */
function findAvailableSeat(s: PartyState): number {
  const free = s.seats.findIndex((seat) => seat === null);
  if (free >= 0) return free;

  const inRound = new Set(roundParticipantIds(s));
  let best = -1;
  s.seats.forEach((seat, i) => {
    if (!seat || seat.releasedAt === null || inRound.has(seat.playerId)) return;
    if (best < 0 || seat.releasedAt < s.seats[best]!.releasedAt!) best = i;
  });
  return best;
}

/** Players taking part in a round that hasn't ended yet (picking or coloring). */
function roundParticipantIds(s: PartyState): PlayerId[] {
  const ph = s.phase;
  if (ph.kind === 'picking') return ph.participants;
  if (ph.kind === 'coloring') return Object.keys(ph.round.participants);
  return [];
}

function seatPlayer(d: Draft, guest: Guest, seatIndex: number) {
  const { s, now } = d;
  s.seats[seatIndex] = { playerId: guest.id, releasedAt: null };

  const existing = s.players[guest.id];
  const returning = existing !== undefined;
  // Their splotch: the one held for them, else their own from before, as long as nobody else has it now; otherwise a
  // free one. (A hold can be a shared shape, given out while every shape was taken: it's swapped here if it still is.)
  const held = s.splotchHolds.find((h) => h.guestId === guest.id)?.splotch;
  s.splotchHolds = s.splotchHolds.filter((h) => h.guestId !== guest.id);
  const inUse = splotchesInUse(s, guest.id);
  const own = [held, existing?.splotch].find((x) => x !== undefined && !inUse.has(x));
  const splotch = own ?? freeSplotch(s, guest.id);

  // Returning players keep their place in the picking order and their color.
  const player: Player = existing ?? {
    ...guest,
    joinOrder: s.nextJoinOrder++,
    splotch,
    status: 'present',
    location: 'lobby',
    galleryAt: null,
    lastInteractionAt: now,
  };
  player.splotch = splotch;
  player.status = 'present';
  player.lastInteractionAt = now;
  player.location = 'lobby';
  s.players[guest.id] = player;

  // Coming back to a round they're part of puts them right back in it.
  const ph = s.phase;
  if (ph.kind === 'picking' && ph.participants.includes(guest.id)) player.location = 'round';
  if (ph.kind === 'coloring') {
    const p = ph.round.participants[guest.id];
    if (p) {
      player.location = 'round';
      p.left = false;
      p.idle = false;
      p.nudgedAt = null;
      p.lastActivityAt = now;
    }
  }
  // Coming back between rounds, before they'd seen the reveal: they pick it up where the party is.
  const revealPending = ph.kind === 'lobby' && s.lastRound?.players.includes(guest.id) && player.galleryAt === null;
  if (revealPending && s.lastRound!.pages.length > 0) player.location = 'reveal';
  d.events.push({ type: 'playerJoined', playerId: guest.id, returning });
  // A returning player who was already done can be the one that brings the party to half.
  if (ph.kind === 'coloring' && ph.round.participants[guest.id]) recheckRound(d, { kind: 'half-done' });
}

function releaseSeat(d: Draft, playerId: PlayerId) {
  const seat = d.s.seats.find((x) => x?.playerId === playerId);
  if (seat) seat.releasedAt = d.now;
}

function leave(d: Draft, player: Player) {
  const { s } = d;
  player.status = 'left';
  releaseSeat(d, player.id);
  d.events.push({ type: 'playerLeft', playerId: player.id });
  if (checkPartyEnd(d)) return;

  const ph = s.phase;
  if (ph.kind === 'picking' && ph.pickerId === player.id) huePicks(d, 'picker-left');
  else if (ph.kind === 'coloring') {
    const p = ph.round.participants[player.id];
    if (p) {
      p.left = true;
      p.nudgedAt = null;
      recheckRound(d, { kind: 'left', playerId: player.id });
    }
  }
}

function checkPartyEnd(d: Draft): boolean {
  if (d.s.status === 'ended') return true;
  if (Object.values(d.s.players).some((p) => p.status === 'present')) return false;
  endParty(d, 'everyone-gone');
  return true;
}

function endParty(d: Draft, reason: 'everyone-gone' | 'abandoned') {
  d.s.status = 'ended';
  d.s.endedReason = reason;
  d.s.line = [];
  d.events.push({ type: 'partyEnded', reason });
}

// ─── Lobby ───────────────────────────────────────────────────────────────────────────────────────────────────────

function startRound(d: Draft, from: PlayerId): CommandResult {
  const ph = d.s.phase;
  if (ph.kind !== 'lobby' || ph.countdownEndsAt !== null) return reject('wrong-phase');
  if (currentPicker(d.s) !== from) return reject('not-the-picker');
  if (lobbyPlayers(d.s).length < RULES.minPlayersToStart) return reject('not-enough-players');
  const gate = galleryGateOpensAt(d.s);
  if (gate === null || d.now < gate) return reject('gallery-protected');
  startLobbyCountdown(d, ph);
  return ok;
}

function startLobbyCountdown(d: Draft, ph: Phases<'lobby'>) {
  ph.countdownEndsAt = d.now + RULES.lobbyCountdownMs;
  d.events.push({ type: 'lobbyCountdownStarted', endsAt: ph.countdownEndsAt });
}

/** Starts or stops the lobby's 10-second countdown to match who's there. Runs after every change. */
function reconcileLobby(d: Draft) {
  const { s, now } = d;
  const ph = s.phase;
  if (ph.kind !== 'lobby') return;
  const count = lobbyPlayers(s).length;

  if (ph.countdownEndsAt !== null) {
    if (count < RULES.minPlayersToStart) {
      ph.countdownEndsAt = null;
      d.events.push({ type: 'lobbyCountdownStopped' });
    }
    return;
  }
  if (count < RULES.minPlayersToStart) return;

  const full = count === RULES.maxPlayers;
  if (ph.round === 1) {
    // Round 1 has no soft limit: people are still arriving by link. The creator starts it, or a full party does.
    if (full) startLobbyCountdown(d, ph);
    return;
  }
  // The soft limit only runs while a round could actually start (2+ in the lobby), and never cuts short anyone's
  // reveal or their first 30 s on the gallery.
  ph.softLimitAt ??= now + RULES.softLimitMs;
  const everyoneBack = (s.lastRound?.players ?? []).every((id) => {
    const p = s.players[id];
    return !p || p.status !== 'present' || p.location === 'lobby';
  });
  const gate = galleryGateOpensAt(s);
  const softLimitHit = now >= ph.softLimitAt && gate !== null && now >= gate;
  if (full || everyoneBack || softLimitHit) startLobbyCountdown(d, ph);
}

// ─── Picking ─────────────────────────────────────────────────────────────────────────────────────────────────────

function startPicking(d: Draft) {
  const { s, now } = d;
  const pickerId = currentPicker(s);
  const lobby = lobbyPlayers(s);
  if (!pickerId || lobby.length < RULES.minPlayersToStart) {
    (s.phase as Phases<'lobby'>).countdownEndsAt = null;
    d.events.push({ type: 'lobbyCountdownStopped' });
    return;
  }

  s.lastPickerOrder = s.players[pickerId]!.joinOrder;
  for (const p of lobby) p.location = 'round';
  const round = (s.phase as Phases<'lobby'>).round;
  const endsAt = now + RULES.pickMs;
  s.phase = {
    kind: 'picking',
    round,
    pickerId,
    startedAt: now,
    endsAt,
    tab: 'all',
    previewPageId: null,
    participants: lobby.map((p) => p.id),
  };
  d.events.push({ type: 'pickingStarted', pickerId, endsAt });
}

function pickingCommand(
  d: Draft,
  from: PlayerId,
  c: Extract<Command, { type: 'openTab' | 'previewPage' | 'chooseForMe' | 'confirmPage' }>,
): CommandResult {
  const ph = d.s.phase;
  if (ph.kind !== 'picking') return reject('wrong-phase');
  if (ph.pickerId !== from) return reject('not-the-picker');

  switch (c.type) {
    case 'openTab':
      ph.tab = c.tab;
      return ok;
    case 'previewPage':
      if (!d.ctx.pages.some((p) => p.id === c.pageId)) return reject('unknown-page');
      ph.previewPageId = c.pageId;
      return ok;
    case 'chooseForMe':
      ph.previewPageId = randomPage(d, ph.tab, ph.previewPageId);
      return ok;
    case 'confirmPage':
      if (!ph.previewPageId) return reject('not-allowed');
      startColoring(d, ph, ph.previewPageId, from, null);
      return ok;
  }
}

function huePicks(d: Draft, reason: 'timeout' | 'picker-left') {
  const ph = d.s.phase as Phases<'picking'>;
  startColoring(d, ph, randomPage(d, ph.tab, null), 'hue', reason);
}

/**
 * Random picks avoid pages played earlier in this party: first within the open tab, then across all pages, and
 * only repeat once everything has been played. `exclude` keeps "choose for me" from landing on the same page twice.
 */
function randomPage(d: Draft, tab: CategoryTab, exclude: PageId | null): PageId {
  const { pages, random } = d.ctx;
  const unplayed = (p: Page) => !(p.id in d.s.playedPages);
  const inTab = pages.filter((p) => tab === 'all' || p.categories.includes(tab));
  for (const tier of [inTab.filter(unplayed), pages.filter(unplayed), pages]) {
    if (tier.length === 0) continue;
    const others = tier.filter((p) => p.id !== exclude);
    const pool = others.length > 0 ? others : tier;
    return pool[Math.floor(random() * pool.length)]!.id;
  }
  throw new Error('The page catalog is empty');
}

function startColoring(
  d: Draft,
  ph: Phases<'picking'>,
  pageId: PageId,
  pickedBy: PlayerId | 'hue',
  hueReason: Round['hueReason'],
) {
  const { s, now } = d;
  const participants: Record<PlayerId, Participant> = {};
  for (const id of ph.participants) {
    participants[id] = {
      playerId: id,
      fills: {},
      done: false,
      lastActivityAt: now,
      nudgedAt: null,
      idle: false,
      left: s.players[id]?.status !== 'present',
    };
  }
  s.playedPages[pageId] = ph.round;
  s.phase = {
    kind: 'coloring',
    round: {
      number: ph.round,
      pageId,
      pickedBy,
      hueReason,
      startedAt: now,
      countdown: null,
      extensionUsed: false,
      reminderShown: false,
      participants,
    },
  };
  d.events.push({ type: 'roundStarted', round: ph.round, pageId, pickedBy, hueReason });
}

// ─── Coloring ────────────────────────────────────────────────────────────────────────────────────────────────────

function coloringCommand(
  d: Draft,
  from: PlayerId,
  c: Extract<Command, { type: 'paint' | 'changeColor' | 'markDone' | 'takeBackDone' | 'addMinute' | 'stillHere' }>,
): CommandResult {
  const ph = d.s.phase;
  // Anything arriving after the cutoff finds the round already over: the phone undoes a rejected fill.
  if (ph.kind !== 'coloring') return reject(d.s.lastRound?.players.includes(from) ? 'round-over' : 'wrong-phase');
  const r = ph.round;
  const p = r.participants[from];
  if (!p || p.left) return reject('not-allowed');

  switch (c.type) {
    case 'paint':
      if (c.fill) p.fills[c.regionId] = c.fill;
      else delete p.fills[c.regionId];
      markActive(d, p);
      return ok;
    case 'changeColor':
    case 'stillHere':
      markActive(d, p);
      return ok;
    case 'markDone':
      if (p.done) return ok;
      p.done = true;
      p.nudgedAt = null;
      if (p.idle) markActive(d, p);
      d.events.push({ type: 'playerDone', playerId: from, done: true });
      recheckRound(d, { kind: 'half-done' });
      return ok;
    case 'takeBackDone':
      if (!p.done) return ok;
      p.done = false;
      p.lastActivityAt = d.now;
      d.events.push({ type: 'playerDone', playerId: from, done: false });
      return ok;
    case 'addMinute':
      // Taps that arrive together all get what they asked for; the minute is only added once.
      if (r.extensionUsed && r.countdown && !p.done) return { ok: true, outcome: 'already-added' };
      if (!isMinuteOffered(r, from, d.now)) return reject('no-offer');
      r.countdown!.endsAt += RULES.extensionMs;
      r.extensionUsed = true;
      markActive(d, p);
      d.events.push({ type: 'minuteAdded', endsAt: r.countdown!.endsAt });
      return { ok: true, outcome: 'added' };
  }
}

/** Activity resets the idle clock and brings an idle player back into the count. */
function markActive(d: Draft, p: Participant) {
  p.lastActivityAt = d.now;
  p.nudgedAt = null;
  if (p.idle) {
    p.idle = false;
    d.events.push({ type: 'playerBack', playerId: p.playerId });
  }
}

/**
 * Rechecks the count after anything that can change it. Everyone active done ends the round at once; otherwise
 * half done (and 2:00 of coloring passed) starts the wrap-up, which never stops or restarts once going.
 * Returns true if the round ended.
 */
function recheckRound(d: Draft, reason: WrapUpReason): boolean {
  const ph = d.s.phase;
  if (ph.kind !== 'coloring') return false;
  const r = ph.round;
  const active = activeParticipants(r);
  if (active.length === 0) {
    endRound(d, 'nobody-active');
    return true;
  }
  if (active.every((p) => p.done)) {
    endRound(d, 'everyone-done');
    return true;
  }
  if (!r.countdown && halfDone(r) && d.now >= r.startedAt + RULES.earliestWrapUpMs) {
    const endsAt = d.now + RULES.wrapUpMs;
    r.countdown = { startedAt: d.now, endsAt, reason };
    d.events.push({ type: 'wrapUpStarted', endsAt, reason });
  }
  return false;
}

function endRound(d: Draft, reason: 'time' | 'everyone-done' | 'nobody-active') {
  const { s, now } = d;
  const r = (s.phase as Phases<'coloring'>).round;
  d.events.push({ type: 'roundEnded', round: r.number, reason });

  // Every page with at least one fill is revealed, including pages from players who left or went idle.
  const pageOwners = Object.values(r.participants)
    .filter((p) => Object.keys(p.fills).length > 0)
    .map((p) => p.playerId)
    .sort((a, b) => s.players[a]!.joinOrder - s.players[b]!.joinOrder);
  const players = Object.keys(r.participants);
  const hue = revealReactions(pageOwners.length, d.ctx.random);
  s.lastRound = {
    number: r.number,
    pageId: r.pageId,
    pickedBy: r.pickedBy,
    endedAt: now,
    players,
    pages: pageOwners.map((id) => ({ playerId: id, fills: r.participants[id]!.fills })),
    reactions: Object.fromEntries(pageOwners.map((id) => [id, []])),
    hue: Object.fromEntries(pageOwners.map((id, i) => [id, { reaction: hue[i]!, sticker: HUE_STICKERS[hue[i]!] }])),
  };

  // The between-rounds idle clock starts now for everyone, not at the last thing they did: a player who was done
  // early, or who waited out the round in the lobby, would otherwise time out the moment it ends.
  for (const p of Object.values(s.players)) if (p.status === 'present') p.lastInteractionAt = now;

  // Each player goes through the reveal at their own pace. With no pages to show, straight back to the lobby.
  for (const id of players) {
    const p = s.players[id]!;
    p.galleryAt = null;
    if (p.status === 'present') p.location = pageOwners.length > 0 ? 'reveal' : 'lobby';
  }
  s.phase = lobbyPhase(r.number + 1);
}

// ─── Reveal ──────────────────────────────────────────────────────────────────────────────────────────────────────

function react(d: Draft, from: PlayerId, pageOwnerId: PlayerId, sticker: string): CommandResult {
  const last = d.s.lastRound;
  // Only people who colored this round react, and only during their reveal; late joiners can watch but not react,
  // and the gallery has no reactions.
  if (!last || !last.players.includes(from) || d.s.players[from]!.location !== 'reveal') return reject('not-allowed');
  const reactions = last.reactions[pageOwnerId];
  if (!reactions || !(STICKERS as readonly string[]).includes(sticker)) return reject('not-allowed');
  // One of each sticker per person per page: a stack shows who sent it, not how many times.
  if (reactions.some((r) => r.from === from && r.sticker === sticker)) return reject('not-allowed');
  reactions.push({ from, sticker, at: d.now });
  d.events.push({ type: 'reaction', pageOwnerId, from, sticker });
  return ok;
}

// ─── After every change ──────────────────────────────────────────────────────────────────────────────────────────

/** Housekeeping that follows any change: party end, the waiting line, the lobby countdown. */
function settle(d: Draft) {
  if (checkPartyEnd(d)) return;
  admitLine(d);
  reconcileLobby(d);
}

/** People in line get seats only between rounds, so nobody lands in the middle of coloring. */
function admitLine(d: Draft) {
  const { s } = d;
  if (s.phase.kind !== 'lobby') return;
  while (s.line.length > 0) {
    const seat = findAvailableSeat(s);
    if (seat < 0) return;
    const guest = s.line.shift()!;
    seatPlayer(d, guest, seat);
    d.events.push({ type: 'lineAdmitted', playerId: guest.id, to: guest.id });
  }
}
