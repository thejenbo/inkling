import { HowItWorks } from '../components/HowItWorks';
import { LobbyCrew } from '../components/LobbyCrew';
import { PartyButton } from '../components/PartyButton';
import { PartyCard } from '../components/PartyCard';
import { PartyLink } from '../components/PartyLink';
import { PartyToolbar } from '../components/PartyToolbar';
import { PartyWelcome } from '../components/PartyWelcome';
import { Timer } from '../components/Timer';
import { seatedPlayers } from '../crew';
import { secondsLeft, useCountdown } from '../hooks/useCountdown';
import { currentPicker, galleryGateOpensAt, lobbyPlayers, type PartyConnection, RULES } from '../party';
import { usePartyState } from '../party/react';
import { PartyScreen } from './PartyScreen';

interface LobbyScreenProps {
  connection: PartyConnection;
  /** The link friends open to join. */
  inviteUrl: string;
  onExit: () => void;
}

/**
 * Figma "Party Lobby Page": who's here, the party link, and the start button. Being in the lobby means you're ready;
 * the picker starts the round, or a full party starts a 10-second countdown on its own.
 */
export function LobbyScreen({ connection, inviteUrl, onExit }: LobbyScreenProps) {
  const state = usePartyState(connection);
  const phase = state.phase;
  const countdownEndsAt = phase.kind === 'lobby' ? phase.countdownEndsAt : null;
  const msLeft = useCountdown(connection, countdownEndsAt);

  const me = state.players[connection.me];
  // Players from the last round still on its reveal or gallery: dimmed, with a frame, so the picker can wait.
  const crew = seatedPlayers(state).map((p) => {
    const where = state.players[p.id]?.location;
    return { ...p, onGallery: !!state.lastRound?.players.includes(p.id) && (where === 'reveal' || where === 'gallery') };
  });
  const openPlaces = RULES.maxPlayers - crew.length;
  const round = phase.kind === 'lobby' ? phase.round : 1;
  const pickerId = currentPicker(state);
  const picker = pickerId ? state.players[pickerId] : undefined;
  const isPicker = pickerId === connection.me;
  const gate = galleryGateOpensAt(state);
  // The gate is past in round 1, and later rounds re-render as players reach the gallery or the lobby.
  const canStart =
    isPicker && lobbyPlayers(state).length >= RULES.minPlayersToStart && gate !== null && gate <= connection.serverNow();
  const counting = msLeft !== null;
  const seconds = msLeft === null ? 0 : secondsLeft(msLeft);

  // Hue's line (Jenny, 2026-12-30). Before the countdown: an open seat means invite someone; a full party is either all
  // back, or waiting on friends still on the reveal or gallery (never named). During the countdown, friends still
  // there can still hop in from their "join" toast.
  const away = crew.filter((p) => p.onGallery).length;
  const speech = counting
    ? away === 0
      ? 'Here we go! Get ready to party!'
      : `Here we go! ${away === 1 ? 'A friend' : 'Friends'} in the gallery can still join the round.`
    : openPlaces > 0
      ? openPlaces === 1
        ? 'Use the link below to invite one more friend!'
        : `Use the link below to invite up to ${openPlaces} friends!`
      : away === 0
        ? 'The crew’s all here! Get ready to party!'
        : `Waiting on ${away === 1 ? 'a friend' : 'a few friends'} still admiring the gallery!`;

  const button = counting
    ? `starting in ${seconds}...`
    : isPicker
      ? round === 1
        ? 'start the party'
        : 'start the next round'
      : `waiting for ${picker?.name ?? 'the crew'}...`;

  return (
    <PartyScreen
      top={
        <PartyToolbar
          players={crew}
          onExit={onExit}
          confirmExit
          timer={counting ? <Timer seconds={seconds} label={round === 1 ? 'until the party starts' : 'until the next round'} /> : undefined}
        />
      }
    >
      {/* The invite wave: inviting friends (the link above the crew) is the lobby's main job. */}
      <PartyWelcome hue="party invite" layout="lobby" animated>
        {speech}
      </PartyWelcome>

      <PartyCard layout="lobby" data-testid="lobby-card">
        <PartyLink url={inviteUrl} />
        <LobbyCrew players={crew} />
        <PartyButton
          voice="user"
          identityColor={me?.color}
          // The arrow means "the party moves forward"; not while waiting on someone else.
          arrow={counting || isPicker}
          fullWidth
          // Disabled, and looking it, once the countdown starts: the party starts on its own (Jenny, 2026-12-21).
          isDisabled={counting || !canStart}
          onPress={() => void connection.send({ type: 'startRound' })}
          data-testid="lobby-start"
        >
          {button}
        </PartyButton>
      </PartyCard>

      <HowItWorks />
    </PartyScreen>
  );
}
