import { useEffect, useMemo, useState } from 'react';
import { ToastRegion } from 'themis-ds';

import { seatedPlayers } from './crew';
import { identityColor, type IdentityColorId } from './identity';
import { createSimulatedParty, type SimulatedParty } from './party';
import { usePartyEvents, usePartyState } from './party/react';
import { loadProfile, type Profile, saveProfile } from './profile';
import { ColoringScreen } from './screens/ColoringScreen';
import { LobbyScreen } from './screens/LobbyScreen';
import { PickScreen } from './screens/PickScreen';
import { RevealScreen } from './screens/RevealScreen';
import { PartySetupScreen, type SetupMode } from './screens/PartySetupScreen';
import { WaitingScreen } from './screens/WaitingScreen';

/**
 * The simulated party prototype. A plain link starts a new party; `?invite` opens a friend's party link instead
 * (a pretend player created it), to try the joiner's side.
 */
export function App() {
  const [profile, setProfile] = useState<Profile>(loadProfile);
  const [invited, setInvited] = useState(() => new URLSearchParams(location.search).has('invite'));
  const [party, setParty] = useState<SimulatedParty | null>(null);
  const [joined, setJoined] = useState(false);

  // A friend's party already exists before you join it: start its simulation as soon as the link opens.
  useEffect(() => {
    if (!invited) return;
    const sim = createSimulatedParty({ me: { id: profile.id, name: profile.name, color: '' }, role: 'joiner' });
    setParty(sim);
    return () => sim.dispose();
  }, [invited, profile.id]);

  const leave = () => {
    if (party && joined) void party.connection.send({ type: 'leave' });
    party?.dispose();
    setParty(null);
    setJoined(false);
    setInvited(false);
    history.replaceState(null, '', location.pathname);
  };

  const submit = ({ name, color }: { name: string; color: IdentityColorId }) => {
    const next = { ...profile, name, color };
    saveProfile(next);
    setProfile(next);
    const me = { id: next.id, name, color: identityColor(color) };
    if (party) {
      void party.connection.send({ type: 'join', name: me.name, color: me.color });
    } else {
      setParty(createSimulatedParty({ me, role: 'creator' }));
    }
    setJoined(true);
  };

  if (party && joined) return <PartyView party={party} onExit={leave} />;
  if (invited && !party) return null;
  return (
    <SetupWithParty
      party={invited ? party : null}
      profile={profile}
      onSubmit={submit}
      onExit={leave}
    />
  );
}

function SetupWithParty(props: {
  party: SimulatedParty | null;
  profile: Profile;
  onSubmit: (details: { name: string; color: IdentityColorId }) => void;
  onExit: () => void;
}) {
  const { party, profile, onSubmit, onExit } = props;
  if (!party) {
    return <PartySetupScreen mode={{ kind: 'create' }} savedName={profile.name} savedColor={profile.color} onSubmit={onSubmit} onExit={onExit} />;
  }
  return <JoinSetup party={party} profile={profile} onSubmit={onSubmit} onExit={onExit} />;
}

/** The joiner's setup screen follows the live party: the legend fills in as other pretend players arrive. */
function JoinSetup(props: {
  party: SimulatedParty;
  profile: Profile;
  onSubmit: (details: { name: string; color: IdentityColorId }) => void;
  onExit: () => void;
}) {
  const state = usePartyState(props.party.connection);
  const mode = useMemo<SetupMode>(() => {
    const seated = seatedPlayers(state);
    const host = Object.values(state.players).find((p) => p.joinOrder === 0);
    return { kind: 'join', hostName: host?.name ?? 'a friend', players: seated };
  }, [state]);
  return <PartySetupScreen mode={mode} savedName={props.profile.name} savedColor={props.profile.color} onSubmit={props.onSubmit} onExit={props.onExit} />;
}

/** Routes by where you are (the reveal and gallery), then by phase and whether you're taking part in the round. */
function PartyView({ party, onExit }: { party: SimulatedParty; onExit: () => void }) {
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
    screen = <RevealScreen connection={party.connection} onExit={onExit} />;
  } else if (watching) {
    screen = <RevealScreen connection={party.connection} onExit={onExit} onWatchDone={() => setWatchRound(null)} />;
  } else if (phase.kind === 'lobby') {
    screen = <LobbyScreen connection={party.connection} inviteUrl={inviteUrl} onExit={onExit} />;
  } else if (phase.kind === 'picking' && phase.pickerId === me) {
    screen = <PickScreen connection={party.connection} onExit={onExit} />;
  } else if (phase.kind === 'coloring' && me in phase.round.participants) {
    screen = <ColoringScreen connection={party.connection} onExit={onExit} />;
  } else {
    screen = <WaitingScreen connection={party.connection} onExit={onExit} />;
  }
  return (
    <>
      {screen}
      {/* Under the top bar (the safe area, 8px, the 40px bar, 8px). */}
      <ToastRegion placement="top-left" topOffset="calc(env(safe-area-inset-top) + 56px)" />
    </>
  );
}
