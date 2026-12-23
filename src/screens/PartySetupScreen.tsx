import * as stylex from '@stylexjs/stylex';
import { type FormEvent, useState } from 'react';
import { TextInput } from 'themis-ds';

import { ColorPicker } from '../components/ColorPicker';
import { HowItWorks } from '../components/HowItWorks';
import { ScenarioMenu } from '../components/ScenarioMenu';
import { NameSplotch, type SplotchShape } from '../components/NameSplotch';
import { PartyButton } from '../components/PartyButton';
import { PartyCard } from '../components/PartyCard';
import { PartyToolbar } from '../components/PartyToolbar';
import { PartyWelcome } from '../components/PartyWelcome';
import { SHORT_SCREEN, useMediaQuery } from '../hooks/useMediaQuery';
import { defaultColorForSeat, identityColor, type IdentityColorId } from '../identity';
import { SPLOTCHES } from '../party';
import { PartyScreen } from './PartyScreen';

export type SetupMode =
  /** Starting a new party. */
  | { kind: 'create' }
  /**
   * Opening a friend's party link. `players` are already seated, in seat order. `splotch` is the shape the party is
   * holding for you, which stays yours however many others join meanwhile.
   */
  | { kind: 'join'; hostName: string; players: readonly { id: string; name: string; color: string }[]; splotch: SplotchShape };

interface PartySetupScreenProps {
  mode: SetupMode;
  /** Saved details from an earlier party, prefilled quietly. */
  savedName: string;
  savedColor: IdentityColorId | null;
  /** `?demo`: the "try a scenario" menu under the form. */
  demo?: boolean;
  onSubmit: (details: { name: string; color: IdentityColorId }) => void;
  onExit: () => void;
}

/**
 * Figma "Party Setup Page": pick a name and a color, then start (creator) or join (invited) the party. The button
 * stays disabled until there's a name. Doubles as the entry screen, so the "how does this work?" link lives here.
 */
export function PartySetupScreen({ mode, savedName, savedColor, demo = false, onSubmit, onExit }: PartySetupScreenProps) {
  const seat = mode.kind === 'join' ? mode.players.length : 0;
  const [name, setName] = useState(savedName);
  const [colorId, setColorId] = useState<IdentityColorId>(
    () => savedColor ?? defaultColorForSeat(seat, mode.kind === 'join' ? mode.players.map((p) => p.color) : []),
  );

  // Joining a friend's party, "join the party" makes Hue throw confetti, and you go in once it has cleared (Jenny,
  // 2026-12-21). Meanwhile the button reads "joining the party..." and is disabled, and looks it.
  const [confetti, setConfetti] = useState(0);
  const [joining, setJoining] = useState<{ name: string; color: IdentityColorId } | null>(null);
  const changeName = (next: string) => setName(next);
  const changeColor = (next: IdentityColorId) => setColorId(next);

  const trimmed = name.trim();
  const myColor = identityColor(colorId);
  // On a short screen (a phone browser's bars showing) the name preview is the medium splotch, so the card fits.
  const shortScreen = useMediaQuery(SHORT_SCREEN);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!trimmed || joining) return;
    if (mode.kind !== 'join') return onSubmit({ name: trimmed, color: colorId });
    setJoining({ name: trimmed, color: colorId });
    setConfetti((c) => c + 1);
  };

  return (
    <PartyScreen top={<PartyToolbar players={mode.kind === 'join' ? mode.players : []} onExit={onExit} />}>
      {/*
        Opening an invite, Hue introduces himself first, so he's known before he "picks a page" for anyone later on
        (Jenny, 2026-12-21).
      */}
      <PartyWelcome
        hue={mode.kind === 'join' ? 'party invite' : 'party'}
        animated
        confetti={confetti}
        onConfettiDone={() => joining && onSubmit(joining)}
        intro={
          mode.kind === 'join'
            ? ['Hi! I’m Hue, your coloring party host!', `You’ve been invited to join ${mode.hostName}’s coloring party!`]
            : undefined
        }
      >
        {mode.kind === 'join'
          ? 'Enter your name and choose a color to join the party.'
          : 'Enter your name and pick a color for this party!'}
      </PartyWelcome>

      <PartyCard onSubmit={submit} data-testid="party-setup-card">
        <NameSplotch
          // The creator's is the first shape; a joiner's is the one the party holds for them.
          shape={mode.kind === 'join' ? mode.splotch : SPLOTCHES[0]}
          size={shortScreen ? 'medium' : 'large'}
          label={trimmed || 'your name'}
          identityColor={myColor}
        />
        <TextInput
          label="your name"
          placeholder="your name"
          value={name}
          onChange={changeName}
          autoComplete="nickname"
          xstyle={styles.fullWidth}
          data-testid="party-setup-name"
        />
        <ColorPicker label="favorite color" value={colorId} onChange={changeColor} />
        <PartyButton
          voice="user"
          identityColor={myColor}
          arrow
          fullWidth
          type="submit"
          isDisabled={!trimmed || !!joining}
          data-testid="party-setup-submit"
        >
          {joining ? 'joining the party...' : mode.kind === 'join' ? 'join the party' : 'start the party'}
        </PartyButton>
      </PartyCard>

      <HowItWorks />
      {demo && <ScenarioMenu />}
    </PartyScreen>
  );
}

const styles = stylex.create({
  fullWidth: { width: '100%' },
});
