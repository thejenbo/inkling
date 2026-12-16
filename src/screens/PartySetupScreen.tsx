import * as stylex from '@stylexjs/stylex';
import { type FormEvent, useState } from 'react';
import { TextInput } from 'themis-ds';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import { ColorPicker } from '../components/ColorPicker';
import { HowItWorksLink } from '../components/HowItWorksLink';
import { HowItWorksModal } from '../components/HowItWorksModal';
import { NameSplotch, splotchForSeat } from '../components/NameSplotch';
import { PartyButton } from '../components/PartyButton';
import { PartyToolbar } from '../components/PartyToolbar';
import { HueWelcome } from '../hue/HueWelcome';
import { defaultColorForSeat, identityColor, type IdentityColorId } from '../identity';
import { PartyScreen } from './PartyScreen';

export type SetupMode =
  /** Starting a new party. */
  | { kind: 'create' }
  /** Opening a friend's party link. `players` are already seated, in seat order. */
  | { kind: 'join'; hostName: string; players: readonly { id: string; name: string; color: string }[] };

interface PartySetupScreenProps {
  mode: SetupMode;
  /** Saved details from an earlier party, prefilled quietly. */
  savedName: string;
  savedColor: IdentityColorId | null;
  onSubmit: (details: { name: string; color: IdentityColorId }) => void;
  onExit: () => void;
}

/**
 * Figma "Party Setup Page": pick a name and a color, then start (creator) or join (invited) the party. The button
 * stays disabled until there's a name. Doubles as the entry screen, so the "how does this work?" link lives here.
 */
export function PartySetupScreen({ mode, savedName, savedColor, onSubmit, onExit }: PartySetupScreenProps) {
  const seat = mode.kind === 'join' ? mode.players.length : 0;
  const [name, setName] = useState(savedName);
  const [colorId, setColorId] = useState<IdentityColorId>(savedColor ?? defaultColorForSeat(seat));
  const [aboutOpen, setAboutOpen] = useState(false);

  const trimmed = name.trim();
  const myColor = identityColor(colorId);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (trimmed) onSubmit({ name: trimmed, color: colorId });
  };

  return (
    <PartyScreen top={<PartyToolbar players={mode.kind === 'join' ? mode.players : []} onExit={onExit} />}>
      <div {...stylex.props(styles.welcome)}>
        <div {...stylex.props(styles.hue)}>
          <HueWelcome variant={mode.kind === 'join' ? 'party invite' : 'party'} mirrored />
        </div>
        <p {...stylex.props(styles.speech)}>
          {mode.kind === 'join'
            ? `you’ve been invited to join ${mode.hostName}’s coloring party!`
            : 'enter your name and pick a color for this party!'}
        </p>
      </div>

      <form {...stylex.props(styles.card)} onSubmit={submit} data-testid="party-setup-card">
        <NameSplotch shape={splotchForSeat(seat)} label={trimmed || 'your name'} identityColor={myColor} />
        <TextInput
          label="your name"
          placeholder="your name"
          value={name}
          onChange={setName}
          autoComplete="nickname"
          xstyle={styles.fullWidth}
          data-testid="party-setup-name"
        />
        <ColorPicker label="favorite color" value={colorId} onChange={setColorId} />
        <PartyButton
          voice="user"
          identityColor={myColor}
          arrow
          fullWidth
          type="submit"
          isDisabled={!trimmed}
          data-testid="party-setup-submit"
        >
          {mode.kind === 'join' ? 'join the party' : 'start the party'}
        </PartyButton>
      </form>

      <div {...stylex.props(styles.about)}>
        <HowItWorksLink onPress={() => setAboutOpen(true)} />
      </div>
      <HowItWorksModal isOpen={aboutOpen} onOpenChange={setAboutOpen} />
    </PartyScreen>
  );
}

const styles = stylex.create({
  welcome: {
    position: 'relative',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    // Hue peeks over the card: his frame ends exactly at the card's top edge.
    height: '98.012px',
  },
  hue: {
    // In Figma Hue starts 11px from the screen edge, 13px left of the content column.
    marginInlineStart: `calc(11px - ${spacing.md})`,
  },
  speech: {
    margin: 0,
    marginTop: '2px',
    width: '146px',
    textAlign: 'center',
    fontFamily: fontTheme.familyBody,
    fontWeight: font.weightBold,
    fontSize: font.sizeSm,
    lineHeight: font.lineHeightSm,
    color: color.text,
  },
  card: {
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: color.background,
    borderStyle: 'solid',
    borderWidth: borderWidth.widthMd,
    borderColor: color.border,
    borderRadius: radius.radiusLg,
  },
  fullWidth: { width: '100%' },
  about: {
    display: 'flex',
    justifyContent: 'center',
    // The link's 44px touch area is taller than it looks; pull it up so the visible text sits 8px under the card.
    marginTop: `calc(${spacing.xs} - 14px)`,
    marginBottom: '-14px',
  },
});
