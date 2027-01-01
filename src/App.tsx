import { useEffect, useMemo, useState } from 'react';
import { ToastRegion } from 'themis-ds';

import { seatedPlayers } from './crew';
import { identityColor, type IdentityColorId } from './identity';
import { createSimulatedParty, randomCrew, RULES, type SimulatedParty, SPLOTCHES } from './party';
import { seededRandom } from './party/simulation/random';
import { usePartyEvents, usePartyState } from './party/react';
import { loadProfile, type Profile, saveProfile } from './profile';
import { findScenario, startScenario } from './scenarios';
import { ColoringScreen } from './screens/ColoringScreen';
import { LobbyScreen } from './screens/LobbyScreen';
import { PickScreen } from './screens/PickScreen';
import { RevealScreen } from './screens/RevealScreen';
import { PartySetupScreen, type SetupMode } from './screens/PartySetupScreen';
import { WaitingScreen } from './screens/WaitingScreen';

/**
 * The simulated party prototype. A plain link starts a new party; `?invite` opens a friend's party link instead
 * (a pretend player created it), to try the joiner's side. `?demo` adds a "Try a scenario" menu to the entry screen,
 * and `?scenario=<name>` opens straight into one (spec: Prototype: demo mode and testing).
 */
/** A new party's robots: a different cast, and different luck, each time (scenarios keep theirs fixed). */
function freshCrew(avoidColor?: string) {
  const seed = Math.floor(Math.random() * 2 ** 31);
  return { seed, bots: randomCrew(seededRandom(seed), avoidColor) };
}

export function App() {
  const [profile, setProfile] = useState<Profile>(loadProfile);
  const [invited, setInvited] = useState(() => new URLSearchParams(location.search).has('invite'));
  const [party, setParty] = useState<SimulatedParty | null>(null);
  const [joined, setJoined] = useState(false);
  const [scenario, setScenario] = useState(() => findScenario(new URLSearchParams(location.search).get('scenario')));
  // An unknown scenario name shows the menu, so a mistyped link still leads somewhere.
  const [demo, setDemo] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.has('demo') || (params.has('scenario') && !scenario);
  });
  const [inScenario, setInScenario] = useState(false);

  // A scenario: build its party, skip to the moment, show it, and play the moment a second later.
  useEffect(() => {
    if (!scenario) return;
    const me = { id: profile.id, name: profile.name || 'you', color: identityColor(profile.color ?? 'red') };
    const started = startScenario(scenario, me);
    setParty(started.party);
    setJoined(true);
    setInScenario(true);
    const timer = setTimeout(started.then, 1_000);
    return () => {
      clearTimeout(timer);
      started.party.dispose();
      started.clock.stop();
    };
    // Once, for the link that opened the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario]);

  // A friend's party already exists before you join it: start its simulation as soon as the link opens.
  useEffect(() => {
    if (!invited) return;
    const sim = createSimulatedParty({ me: { id: profile.id, name: profile.name, color: '' }, role: 'joiner', ...freshCrew() });
    setParty(sim);
    return () => sim.dispose();
  }, [invited, profile.id]);

  const leave = () => {
    if (party && joined) void party.connection.send({ type: 'leave' });
    party?.dispose();
    setParty(null);
    setJoined(false);
    setInvited(false);
    // Leaving a scenario goes back to the menu of scenarios.
    const backToMenu = inScenario || demo;
    setInScenario(false);
    setScenario(undefined);
    setDemo(backToMenu);
    history.replaceState(null, '', backToMenu ? `${location.pathname}?demo` : location.pathname);
  };

  const submit = ({ name, color }: { name: string; color: IdentityColorId }) => {
    const next = { ...profile, name, color };
    saveProfile(next);
    setProfile(next);
    const me = { id: next.id, name, color: identityColor(color) };
    if (party) {
      void party.connection.send({ type: 'join', name: me.name, color: me.color });
    } else {
      setParty(createSimulatedParty({ me, role: 'creator', ...freshCrew(me.color) }));
    }
    setJoined(true);
  };

  if (party && joined) {
    return (
      <PartyView
        party={party}
        onExit={leave}
        tourWelcome={inScenario ? !!scenario?.tour : undefined}
        // Scenarios show the reveal as a first-timer sees it, react button pulse and all.
        firstReveal={inScenario ? true : undefined}
      />
    );
  }
  if ((invited || scenario) && !party) return null;
  return (
    <SetupWithParty
      party={invited ? party : null}
      profile={profile}
      demo={demo}
      onSubmit={submit}
      onExit={leave}
    />
  );
}

function SetupWithParty(props: {
  party: SimulatedParty | null;
  demo: boolean;
  profile: Profile;
  onSubmit: (details: { name: string; color: IdentityColorId }) => void;
  onExit: () => void;
}) {
  const { party, profile, demo, onSubmit, onExit } = props;
  if (!party) {
    return (
      <PartySetupScreen
        mode={{ kind: 'create' }}
        savedName={profile.name}
        savedColor={profile.color}
        demo={demo}
        onSubmit={onSubmit}
        onExit={onExit}
      />
    );
  }
  return <JoinSetup party={party} profile={profile} onSubmit={onSubmit} onExit={onExit} />;
}

/**
 * The joiner's setup screen follows the live party: the legend fills in as other pretend players arrive. The party
 * holds a splotch for this joiner while the screen is open, so the shape they see stays theirs however many others
 * join meanwhile; leaving without joining lets it go.
 */
function JoinSetup(props: {
  party: SimulatedParty;
  profile: Profile;
  onSubmit: (details: { name: string; color: IdentityColorId }) => void;
  onExit: () => void;
}) {
  const connection = props.party.connection;
  const state = usePartyState(connection);
  useEffect(() => {
    void connection.send({ type: 'holdSplotch' });
    // Refresh the hold well before it lapses, for as long as the screen is open.
    const id = setInterval(() => void connection.send({ type: 'holdSplotch' }), RULES.splotchHoldMs / 2);
    return () => {
      clearInterval(id);
      // Ignored once joined (or waiting in line): the splotch is theirs by then.
      void connection.send({ type: 'releaseSplotch' });
    };
  }, [connection]);
  const mode = useMemo<SetupMode>(() => {
    const seated = seatedPlayers(state);
    const host = Object.values(state.players).find((p) => p.joinOrder === 0);
    // Until the hold arrives, the first shape nobody seated has.
    const splotch =
      state.splotchHolds.find((h) => h.guestId === connection.me)?.splotch ??
      SPLOTCHES.find((x) => !seated.some((p) => p.splotch === x)) ??
      SPLOTCHES[0];
    return { kind: 'join', hostName: host?.name ?? 'a friend', players: seated, splotch };
  }, [state, connection.me]);
  return <PartySetupScreen mode={mode} savedName={props.profile.name} savedColor={props.profile.color} onSubmit={props.onSubmit} onExit={props.onExit} />;
}

/** Routes by where you are (the reveal and gallery), then by phase and whether you're taking part in the round. */
function PartyView({
  party,
  onExit,
  tourWelcome,
  firstReveal: demoFirstReveal,
}: {
  party: SimulatedParty;
  onExit: () => void;
  /** Whether the coloring page offers the first-time tour; by default, only on this browser's first coloring page. */
  tourWelcome?: boolean;
  /** Whether the reveal counts as a first one (its react button pulses); by default, only this browser's first. */
  firstReveal?: boolean;
}) {
  const state = usePartyState(party.connection);
  const me = party.connection.me;
  const phase = state.phase;
  const inviteUrl = `${location.origin}${location.pathname}?invite=${state.id}`;
  const where = state.players[me]?.location;

  // Players who waited out a round in the lobby (they joined mid-round) watch its reveal too, without reacting
  // (spec: Leaving, rejoining and the next round). Only this phone knows: the party still counts them as in the
  // lobby, so they never hold up the next round. Watching ends when they continue, or when the next round starts.
  const [watchRound, setWatchRound] = useState<number | null>(null);
  usePartyEvents(party.connection, (e) => {
    if (e.type === 'roundEnded') setWatchRound(e.round);
  });
  const last = state.lastRound;
  const watching =
    watchRound !== null &&
    last?.number === watchRound &&
    !last.players.includes(me) &&
    last.pages.length > 0 &&
    where === 'lobby' &&
    phase.kind === 'lobby';

  let screen;
  // The reveal and the gallery go at each player's own pace, whatever the party has moved on to.
  if (where === 'reveal' || where === 'gallery') {
    screen = <RevealScreen connection={party.connection} onExit={onExit} firstReveal={demoFirstReveal} />;
  } else if (watching) {
    screen = <RevealScreen connection={party.connection} onExit={onExit} onWatchDone={() => setWatchRound(null)} />;
  } else if (phase.kind === 'lobby') {
    screen = <LobbyScreen connection={party.connection} inviteUrl={inviteUrl} onExit={onExit} />;
  } else if (phase.kind === 'picking' && phase.pickerId === me) {
    screen = <PickScreen connection={party.connection} onExit={onExit} />;
  } else if (phase.kind === 'coloring' && me in phase.round.participants) {
    screen = <ColoringScreen connection={party.connection} onExit={onExit} tourWelcome={tourWelcome} />;
  } else {
    screen = <WaitingScreen connection={party.connection} onExit={onExit} />;
  }
  return (
    <>
      {screen}
      {/*
        Figma: 16px under the top bar, which ends 48px under the safe area (8px, then the 40px bar). Themis adds its
        own 24px edge and the safe area to this offset, so 40px puts toasts at 64px.
      */}
      <ToastRegion placement="top-left" topOffset="40px" />
    </>
  );
}
