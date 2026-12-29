import { describe, expect, it } from 'vitest';

import { advance, applyCommand, createParty } from './engine';
import { PAGES } from './pages';
import { HUE_STICKERS, RULES } from './rules';
import { seededRandom } from './simulation/random';
import type { Command, PartyEvent, PartyState, Phase, Round } from './types';

const SEC = 1_000;
const MIN = 60 * SEC;

/** Drives the engine by hand: `send` acts as a player, `wait` moves time forward. */
function party(players = ['a']) {
  let now = 0;
  const random = seededRandom(7);
  let state: PartyState = createParty({ id: 'p', creator: guest(players[0]!), now });
  const events: PartyEvent[] = [];
  const ctx = () => ({ now, pages: PAGES, random });

  const h = {
    get state() {
      return state;
    },
    get now() {
      return now;
    },
    events,
    send(from: string, command: Command) {
      const step = applyCommand(state, from, command, ctx());
      state = step.state;
      events.push(...step.events);
      return step.result;
    },
    wait(ms: number) {
      now += ms;
      const step = advance(state, ctx());
      state = step.state;
      events.push(...step.events);
    },
    phase<K extends Phase['kind']>(kind: K): Extract<Phase, { kind: K }> {
      expect(state.phase.kind).toBe(kind);
      return state.phase as Extract<Phase, { kind: K }>;
    },
    round(): Round {
      const ph = state.phase;
      if (ph.kind !== 'coloring') throw new Error(`no round in ${ph.kind}`);
      return ph.round;
    },
    eventsOf<T extends PartyEvent['type']>(type: T) {
      return events.filter((e): e is Extract<PartyEvent, { type: T }> => e.type === type);
    },
    /** Lobby → countdown → picking → coloring, with the picker choosing a page. */
    startColoring() {
      const lobby = state.phase;
      if (lobby.kind === 'lobby' && lobby.countdownEndsAt === null) {
        const picker = Object.values(state.players).sort((x, y) => x.joinOrder - y.joinOrder)[0]!.id;
        expect(h.send(picker, { type: 'startRound' })).toEqual({ ok: true });
      }
      h.wait(RULES.lobbyCountdownMs);
      const picking = h.phase('picking');
      h.send(picking.pickerId, { type: 'chooseForMe' });
      h.send(picking.pickerId, { type: 'confirmPage' });
      return h.phase('coloring').round;
    },
    paint(from: string, region = 'r1') {
      return h.send(from, { type: 'paint', regionId: region, fill: { type: 'solid', color: 'red' }, cause: 'fill' });
    },
  };
  for (const id of players.slice(1)) h.send(id, { type: 'join', name: id, color: 'blue' });
  return h;
}

function guest(id: string) {
  return { id, name: id.toUpperCase(), color: 'red' };
}

describe('lobby', () => {
  it('needs two players, then counts down 10 seconds to picking, creator first', () => {
    const h = party(['a']);
    expect(h.send('a', { type: 'startRound' })).toEqual({ ok: false, reason: 'not-enough-players' });
    h.send('b', { type: 'join', name: 'B', color: 'blue' });
    expect(h.send('b', { type: 'startRound' })).toEqual({ ok: false, reason: 'not-the-picker' });
    expect(h.send('a', { type: 'startRound' })).toEqual({ ok: true });
    h.wait(RULES.lobbyCountdownMs - 1);
    h.phase('lobby');
    h.wait(1);
    expect(h.phase('picking').pickerId).toBe('a');
  });

  it('starts the countdown by itself when four are in', () => {
    const h = party(['a', 'b', 'c', 'd']);
    expect(h.phase('lobby').countdownEndsAt).toBe(RULES.lobbyCountdownMs);
  });

  it('stops the countdown when the lobby drops below two', () => {
    const h = party(['a', 'b']);
    h.send('a', { type: 'startRound' });
    h.send('b', { type: 'leave' });
    expect(h.phase('lobby').countdownEndsAt).toBeNull();
    expect(h.eventsOf('lobbyCountdownStopped')).toHaveLength(1);
  });
});

describe('wrap-up countdown', () => {
  it('waits for half the active party, rounded up', () => {
    const h = party(['a', 'b', 'c', 'd']);
    h.startColoring();
    h.wait(3 * MIN);
    h.send('a', { type: 'markDone' });
    expect(h.round().countdown).toBeNull();
    h.send('b', { type: 'markDone' });
    expect(h.round().countdown?.reason).toEqual({ kind: 'half-done' });
  });

  it('starts at exactly 2:00 when half was done earlier', () => {
    const h = party(['a', 'b', 'c', 'd']);
    const r = h.startColoring();
    h.wait(70 * SEC);
    h.send('a', { type: 'markDone' });
    h.send('b', { type: 'markDone' });
    expect(h.round().countdown).toBeNull();
    h.wait(2 * MIN);
    const countdown = h.round().countdown!;
    expect(countdown.startedAt).toBe(r.startedAt + RULES.earliestWrapUpMs);
    expect(countdown.endsAt).toBe(countdown.startedAt + RULES.wrapUpMs);
  });

  it('goes straight to the reveal when everyone is done, even before 2:00', () => {
    const h = party(['a', 'b']);
    h.startColoring();
    h.paint('a');
    h.wait(70 * SEC);
    h.send('a', { type: 'markDone' });
    h.send('b', { type: 'markDone' });
    expect(h.phase('lobby').round).toBe(2);
    expect(h.state.players.a?.location).toBe('reveal');
    expect(h.eventsOf('roundEnded')[0]?.reason).toBe('everyone-done');
  });

  it('never stops once started, and ends the round at the cutoff', () => {
    const h = party(['a', 'b']);
    h.startColoring();
    h.paint('a');
    h.wait(3 * MIN);
    h.send('a', { type: 'markDone' });
    const { endsAt } = h.round().countdown!;
    h.send('a', { type: 'takeBackDone' });
    expect(h.round().countdown?.endsAt).toBe(endsAt);
    h.wait(endsAt - h.now + RULES.networkAllowanceMs - 1);
    h.phase('coloring');
    h.wait(1);
    h.phase('lobby');
  });

  it('names the player whose exit started it', () => {
    const h = party(['a', 'b', 'c']);
    h.startColoring();
    h.wait(3 * MIN);
    h.send('a', { type: 'markDone' });
    expect(h.round().countdown).toBeNull();
    h.send('c', { type: 'leave' });
    expect(h.eventsOf('wrapUpStarted')[0]?.reason).toEqual({ kind: 'left', playerId: 'c' });
  });

  it('starts the reveal at once when the last player still here is done', () => {
    const h = party(['a', 'b']);
    h.startColoring();
    h.paint('b');
    h.send('b', { type: 'leave' });
    h.send('a', { type: 'markDone' });
    h.phase('lobby');
    expect(h.state.lastRound?.pages.map((p) => p.playerId)).toEqual(['b']);
  });
});

describe('+1:00', () => {
  function inWrapUp() {
    const h = party(['a', 'b', 'c']);
    h.startColoring();
    h.wait(3 * MIN);
    h.send('a', { type: 'markDone' });
    h.send('b', { type: 'markDone' });
    return h;
  }

  it('is offered only from 0:30 left, to players not done', () => {
    const h = inWrapUp();
    expect(h.send('c', { type: 'addMinute' })).toEqual({ ok: false, reason: 'no-offer' });
    const { endsAt } = h.round().countdown!;
    h.wait(endsAt - RULES.extensionOfferMs - h.now);
    expect(h.send('a', { type: 'addMinute' })).toEqual({ ok: false, reason: 'no-offer' });
    expect(h.send('c', { type: 'addMinute' })).toEqual({ ok: true, outcome: 'added' });
    expect(h.round().countdown!.endsAt).toBe(endsAt + RULES.extensionMs);
  });

  it('is added once, and a second tapper still hears it was added', () => {
    const h = inWrapUp();
    h.send('b', { type: 'takeBackDone' });
    h.wait(h.round().countdown!.endsAt - h.now - 5 * SEC);
    h.send('c', { type: 'addMinute' });
    expect(h.send('b', { type: 'addMinute' })).toEqual({ ok: true, outcome: 'already-added' });
    expect(h.eventsOf('minuteAdded')).toHaveLength(1);
  });

  it('counts a tap within the network allowance after 0:00', () => {
    const h = inWrapUp();
    h.wait(h.round().countdown!.endsAt - h.now + RULES.networkAllowanceMs - 1);
    expect(h.send('c', { type: 'addMinute' })).toEqual({ ok: true, outcome: 'added' });
  });
});

describe('the cutoff', () => {
  it('rejects a fill that arrives after the round ends', () => {
    const h = party(['a', 'b']);
    h.startColoring();
    h.paint('a');
    h.wait(3 * MIN);
    h.send('b', { type: 'markDone' });
    h.wait(RULES.wrapUpMs + RULES.networkAllowanceMs);
    expect(h.paint('a', 'r2')).toEqual({ ok: false, reason: 'round-over' });
  });
});

describe('idle players', () => {
  it('nudges after 5:00, drops them after 60 s more, and rechecks the count', () => {
    const h = party(['a', 'b', 'c']);
    h.startColoring();
    h.send('a', { type: 'markDone' });
    h.wait(4 * MIN);
    h.paint('c');
    h.wait(1 * MIN);
    expect(h.eventsOf('stillColoringNudge').map((e) => e.playerId)).toEqual(['b']);
    h.wait(RULES.idleAnswerMs);
    expect(h.round().participants.b!.idle).toBe(true);
    expect(h.eventsOf('wrapUpStarted')[0]?.reason).toEqual({ kind: 'idle', playerId: 'b' });
  });

  it('never nudges a done player, and any activity brings an idle player back', () => {
    const h = party(['a', 'b', 'c', 'd']);
    h.startColoring();
    h.send('a', { type: 'markDone' });
    for (let i = 0; i < 6; i++) {
      h.paint('d');
      h.wait(MIN);
    }
    expect(h.eventsOf('stillColoringNudge').map((e) => e.playerId).sort()).toEqual(['b', 'c']);
    expect(h.round().participants.b!.idle).toBe(true);
    h.send('b', { type: 'changeColor' });
    expect(h.round().participants.b!.idle).toBe(false);
    expect(h.round().countdown).not.toBeNull();
  });

  it('reminds the party once at 20:00 if nobody is done', () => {
    const h = party(['a', 'b']);
    h.startColoring();
    for (let i = 0; i < 25; i++) {
      h.paint('a');
      h.paint('b');
      h.wait(MIN);
    }
    expect(h.eventsOf('nobodyDoneReminder')).toHaveLength(1);
  });
});

describe('picking', () => {
  it('lets Hue pick an unplayed page when time runs out', () => {
    const h = party(['a', 'b']);
    h.send('a', { type: 'startRound' });
    h.wait(RULES.lobbyCountdownMs + RULES.pickMs);
    const r = h.phase('coloring').round;
    expect(r.pickedBy).toBe('hue');
    expect(r.hueReason).toBe('timeout');
  });

  it('lets Hue pick right away when the picker leaves', () => {
    const h = party(['a', 'b', 'c']);
    h.send('a', { type: 'startRound' });
    h.wait(RULES.lobbyCountdownMs);
    h.send('a', { type: 'leave' });
    expect(h.phase('coloring').round.hueReason).toBe('picker-left');
  });

  it('gives "choose for me" a different page each tap, within the open tab', () => {
    const h = party(['a', 'b']);
    h.send('a', { type: 'startRound' });
    h.wait(RULES.lobbyCountdownMs);
    h.send('a', { type: 'openTab', tab: 'animals' });
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      h.send('a', { type: 'chooseForMe' });
      seen.push(h.phase('picking').previewPageId!);
    }
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);
    const animals = PAGES.filter((p) => p.categories.includes('animals')).map((p) => p.id);
    for (const id of seen) expect(animals).toContain(id);
  });
});

describe('between rounds', () => {
  function afterRoundOne() {
    const h = party(['a', 'b', 'c']);
    h.startColoring();
    for (const id of ['a', 'b', 'c']) h.paint(id);
    for (const id of ['a', 'b', 'c']) h.send(id, { type: 'markDone' });
    h.phase('lobby');
    return h;
  }
  const seeGallery = (h: ReturnType<typeof party>, ids: string[]) => {
    for (const id of ids) expect(h.send(id, { type: 'seeGallery' })).toEqual({ ok: true });
  };

  it('can’t start while anyone from the round is still in their reveal', () => {
    const h = afterRoundOne();
    seeGallery(h, ['a', 'b']);
    h.wait(RULES.protectedGalleryMs);
    h.send('a', { type: 'playAgain' });
    h.send('b', { type: 'playAgain' });
    h.wait(5 * RULES.softLimitMs);
    expect(h.send('b', { type: 'startRound' })).toEqual({ ok: false, reason: 'gallery-protected' });
    expect(h.phase('lobby').countdownEndsAt).toBeNull();
    // c reaches the gallery: 30 s later the soft limit (long since passed) starts the countdown.
    seeGallery(h, ['c']);
    h.wait(RULES.protectedGalleryMs - 1);
    expect(h.phase('lobby').countdownEndsAt).toBeNull();
    h.wait(1);
    expect(h.phase('lobby').countdownEndsAt).not.toBeNull();
  });

  it('protects each player’s first 30 s of the gallery, then the next picker can start', () => {
    const h = afterRoundOne();
    seeGallery(h, ['a', 'b', 'c']);
    h.send('b', { type: 'playAgain' });
    h.send('a', { type: 'playAgain' });
    expect(h.send('b', { type: 'startRound' })).toEqual({ ok: false, reason: 'gallery-protected' });
    h.wait(RULES.protectedGalleryMs);
    expect(h.send('b', { type: 'startRound' })).toEqual({ ok: true });
    h.wait(RULES.lobbyCountdownMs);
    expect(h.phase('picking').participants.sort()).toEqual(['a', 'b']);
  });

  it('starts by itself once everyone from the last round is back', () => {
    const h = afterRoundOne();
    seeGallery(h, ['a', 'b', 'c']);
    for (const id of ['a', 'b', 'c']) h.send(id, { type: 'playAgain' });
    expect(h.phase('lobby').countdownEndsAt).not.toBeNull();
  });

  it('starts by itself 60 s after the lobby has two', () => {
    const h = afterRoundOne();
    seeGallery(h, ['a', 'b', 'c']);
    h.send('a', { type: 'playAgain' });
    h.send('b', { type: 'playAgain' });
    h.wait(RULES.softLimitMs);
    expect(h.phase('lobby').countdownEndsAt).not.toBeNull();
  });
});

describe('reveal', () => {
  function revealing() {
    const h = party(['a', 'b', 'c']);
    h.startColoring();
    h.paint('a');
    h.paint('c');
    h.send('e', { type: 'join', name: 'E', color: 'pink' });
    for (const id of ['a', 'b', 'c']) h.send(id, { type: 'markDone' });
    return h;
  }

  it('shows only pages with fills', () => {
    const h = revealing();
    expect(h.state.lastRound?.pages.map((p) => p.playerId)).toEqual(['a', 'c']);
  });

  it('gives each page a different Hue reaction, with the sticker that matches it (never the skull)', () => {
    const { hue } = revealing().state.lastRound!;
    expect(Object.keys(hue)).toEqual(['a', 'c']);
    expect(new Set(Object.values(hue).map((h) => h.reaction)).size).toBe(2);
    for (const h of Object.values(hue)) expect(h.sticker).toBe(HUE_STICKERS[h.reaction]);
    expect(Object.values(HUE_STICKERS)).not.toContain('skull');
  });

  it('lets people who colored react to any page, back and forth, until they reach the gallery', () => {
    const h = revealing();
    expect(h.send('b', { type: 'react', pageOwnerId: 'c', sticker: 'heart' })).toEqual({ ok: true });
    expect(h.send('b', { type: 'react', pageOwnerId: 'a', sticker: 'star' })).toEqual({ ok: true });
    expect(h.send('b', { type: 'react', pageOwnerId: 'b', sticker: 'star' })).toEqual({ ok: false, reason: 'not-allowed' });
    h.send('b', { type: 'seeGallery' });
    expect(h.send('b', { type: 'react', pageOwnerId: 'a', sticker: 'heart' })).toEqual({ ok: false, reason: 'not-allowed' });
    expect(h.state.lastRound?.reactions.a).toHaveLength(1);
  });

  it('takes each sticker once per person per page, and only the four stickers', () => {
    const h = revealing();
    expect(h.send('b', { type: 'react', pageOwnerId: 'a', sticker: 'heart' })).toEqual({ ok: true });
    expect(h.send('b', { type: 'react', pageOwnerId: 'a', sticker: 'heart' })).toEqual({ ok: false, reason: 'not-allowed' });
    expect(h.send('c', { type: 'react', pageOwnerId: 'a', sticker: 'heart' })).toEqual({ ok: true });
    expect(h.send('b', { type: 'react', pageOwnerId: 'c', sticker: 'heart' })).toEqual({ ok: true });
    expect(h.send('b', { type: 'react', pageOwnerId: 'a', sticker: 'wow' })).toEqual({ ok: false, reason: 'not-allowed' });
    expect(h.state.lastRound?.reactions.a.map((r) => [r.from, r.sticker])).toEqual([
      ['b', 'heart'],
      ['c', 'heart'],
    ]);
  });

  it('starts the between-rounds idle clock when the round ends, not at the last thing someone did', () => {
    // A long round: A is done early, E joins mid-round and waits, B and C color for 12 minutes.
    const h = party(['a', 'b', 'c']);
    h.startColoring();
    h.paint('a');
    h.send('a', { type: 'markDone' });
    h.send('e', { type: 'join', name: 'E', color: 'pink' });
    for (let t = 0; t < 4; t++) {
      h.wait(3 * 60_000);
      h.paint('b');
      h.paint('c');
    }
    h.send('b', { type: 'markDone' });
    h.send('c', { type: 'markDone' });
    h.phase('lobby');
    h.wait(1_000);
    expect(h.state.players.a?.status).toBe('present');
    expect(h.state.players.e?.status).toBe('present');
    h.wait(RULES.outsideRoundIdleMs);
    expect(h.state.players.a?.status).toBe('idle');
    expect(h.state.players.e?.status).toBe('idle');
  });

  it('lets late joiners watch but not react', () => {
    const h = revealing();
    expect(h.state.players.e?.location).toBe('lobby');
    expect(h.send('e', { type: 'react', pageOwnerId: 'a', sticker: 'heart' })).toEqual({ ok: false, reason: 'not-allowed' });
  });

  it('brings a player who left mid-round back into the reveal', () => {
    const h = party(['a', 'b', 'c']);
    h.startColoring();
    h.paint('c');
    h.send('c', { type: 'leave' });
    h.send('a', { type: 'markDone' });
    h.send('b', { type: 'markDone' });
    h.send('c', { type: 'join', name: 'C', color: 'green' });
    expect(h.state.players.c?.location).toBe('reveal');
  });
});

describe('seats and the waiting line', () => {
  it('puts a fifth person in line and seats them when the round ends', () => {
    const h = party(['a', 'b', 'c', 'd']);
    h.startColoring();
    h.paint('a');
    h.send('d', { type: 'leave' });
    // d's seat stays with d for the rest of the round.
    expect(h.send('e', { type: 'join', name: 'E', color: 'pink' })).toEqual({ ok: true, outcome: 'in-line', position: 1 });
    for (const id of ['a', 'b', 'c']) h.send(id, { type: 'markDone' });
    expect(h.eventsOf('lineAdmitted').map((e) => e.playerId)).toEqual(['e']);
    expect(h.state.players.e?.status).toBe('present');
  });

  it('gives a returning player their own seat back while it is still held', () => {
    const h = party(['a', 'b', 'c', 'd']);
    h.send('b', { type: 'leave' });
    expect(h.send('b', { type: 'join', name: 'B', color: 'blue' })).toEqual({ ok: true, outcome: 'seated' });
    expect(h.state.players.b?.joinOrder).toBe(1);
  });

  it('hands out the longest-held seat first', () => {
    const h = party(['a', 'b', 'c', 'd']);
    h.send('c', { type: 'leave' });
    h.wait(SEC);
    h.send('b', { type: 'leave' });
    h.send('e', { type: 'join', name: 'E', color: 'pink' });
    expect(h.state.seats.findIndex((s) => s?.playerId === 'e')).toBe(2);
  });
});

describe('party end', () => {
  it('ends when everyone has gone, and the link can’t revive it', () => {
    const h = party(['a', 'b']);
    h.send('a', { type: 'leave' });
    h.send('b', { type: 'leave' });
    expect(h.state.status).toBe('ended');
    expect(h.send('a', { type: 'join', name: 'A', color: 'red' })).toEqual({ ok: false, reason: 'party-ended' });
  });

  it('ends when the lobby sits untouched for 10:00', () => {
    const h = party(['a']);
    h.wait(RULES.outsideRoundIdleMs);
    expect(h.state.endedReason).toBe('everyone-gone');
  });
});

describe('splotches', () => {
  const splotchOf = (h: ReturnType<typeof party>, id: string) => h.state.players[id]!.splotch;
  const heldFor = (h: ReturnType<typeof party>, id: string) => h.state.splotchHolds.find((x) => x.guestId === id)?.splotch;

  it('gives the creator the first shape and each joiner their own', () => {
    const h = party(['a', 'b', 'c']);
    expect([splotchOf(h, 'a'), splotchOf(h, 'b'), splotchOf(h, 'c')]).toEqual(['a', 'b', 'c']);
  });

  it('holds a joiner’s shape while they’re on the setup screen, so others joining meanwhile get their own', () => {
    const h = party(['a']);
    h.send('x', { type: 'holdSplotch' });
    expect(heldFor(h, 'x')).toBe('b');
    h.send('y', { type: 'join', name: 'Y', color: 'blue' });
    expect(splotchOf(h, 'y')).toBe('c');
    h.send('x', { type: 'join', name: 'X', color: 'green' });
    expect(splotchOf(h, 'x')).toBe('b');
    expect(h.state.splotchHolds).toEqual([]);
  });

  it('gives people on the setup screen at the same time different shapes', () => {
    const h = party(['a']);
    h.send('x', { type: 'holdSplotch' });
    h.send('y', { type: 'holdSplotch' });
    expect([heldFor(h, 'x'), heldFor(h, 'y')]).toEqual(['b', 'c']);
  });

  it('lets a hold go when they leave the setup screen, or when their phone stops refreshing it', () => {
    const h = party(['a']);
    h.send('x', { type: 'holdSplotch' });
    h.send('x', { type: 'releaseSplotch' });
    expect(heldFor(h, 'x')).toBeUndefined();

    // The creator keeps tapping meanwhile, so they don't go idle and end the party.
    const wait = (ms: number) => {
      for (let left = ms; left > 0; left -= MIN) {
        h.wait(Math.min(MIN, left));
        h.send('a', { type: 'seeGallery' });
      }
    };
    h.send('y', { type: 'holdSplotch' });
    wait(RULES.splotchHoldMs - MIN);
    h.send('y', { type: 'holdSplotch' });
    wait(RULES.splotchHoldMs - MIN);
    expect(heldFor(h, 'y')).toBe('b');
    wait(MIN);
    expect(heldFor(h, 'y')).toBeUndefined();
  });

  it('swaps a shared shape, given out while every shape was taken, for a free one once they get a seat', () => {
    const h = party(['a', 'b', 'c', 'd']);
    h.send('x', { type: 'join', name: 'X', color: 'green' });
    expect(h.state.line.map((g) => g.id)).toEqual(['x']);
    expect(heldFor(h, 'x')).toBe('a');
    // In the lobby, C leaving opens their seat to X straight away.
    h.send('c', { type: 'leave' });
    expect(h.state.line).toEqual([]);
    expect(splotchOf(h, 'x')).toBe('c');
  });

  it('keeps a player’s shape for them while their seat is held, and gives it back when they return', () => {
    const h = party(['a', 'b', 'c']);
    h.send('b', { type: 'leave' });
    h.send('x', { type: 'join', name: 'X', color: 'green' });
    expect(splotchOf(h, 'x')).toBe('d');
    h.send('b', { type: 'join', name: 'B', color: 'blue' });
    expect(splotchOf(h, 'b')).toBe('b');
  });
});
