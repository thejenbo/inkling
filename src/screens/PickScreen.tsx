import * as stylex from '@stylexjs/stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';

import { CategoryTabs } from '../components/CategoryTabs';
import { PageGrid } from '../components/PageGrid';
import { PartyButton } from '../components/PartyButton';
import { PartyToolbar } from '../components/PartyToolbar';
import { PickerBanner } from '../components/PickerBanner';
import { Timer } from '../components/Timer';
import { seatedPlayers } from '../crew';
import { usePreloadPage } from '../pages';
import { secondsLeft, useCountdown } from '../hooks/useCountdown';
import { PAGES, type PartyConnection, RULES } from '../party';
import { usePartyState } from '../party/react';
import { PartyScreen } from './PartyScreen';

interface PickScreenProps {
  connection: PartyConnection;
  onExit: () => void;
}

/**
 * Figma "Coloring Page Selection Page": the picker chooses the round's page. Tabs filter by category, "pick for me"
 * chooses a random page from the open tab, and "start coloring" starts the round. The choice and the tab live on the
 * server, so Hue's pick on timeout uses the same tab.
 */
export function PickScreen({ connection, onExit }: PickScreenProps) {
  const state = usePartyState(connection);
  const phase = state.phase.kind === 'picking' ? state.phase : null;
  const msLeft = useCountdown(connection, phase?.endsAt ?? null);
  const me = state.players[connection.me];
  const send = connection.send.bind(connection);
  usePreloadPage(phase?.previewPageId);

  // Spec: at 0:30 the picker gets a nudge. The banner turns into it (not a second toast over it).
  const nudge = msLeft !== null && msLeft <= RULES.pickNudgeMs ? { durationMs: RULES.pickNudgeMs, msLeft } : null;

  if (!phase || !me) return null;
  const pages = PAGES.filter((p) => phase.tab === 'all' || p.categories.includes(phase.tab));
  const selected = phase.previewPageId;

  return (
    <PartyScreen
      layout="fill"
      top={
        <PartyToolbar
          players={seatedPlayers(state)}
          onExit={onExit}
          confirmExit
          timer={msLeft !== null ? <Timer seconds={secondsLeft(msLeft)} label="left to pick a page" /> : undefined}
        />
      }
    >
      <div {...stylex.props(styles.content)}>
        <PickerBanner identityColor={me.color} onPickForMe={() => void send({ type: 'chooseForMe' })} nudge={nudge} />
        <CategoryTabs value={phase.tab} onChange={(tab) => void send({ type: 'openTab', tab })} />
        <div {...stylex.props(styles.scroller)}>
          <PageGrid pages={pages} selected={selected} onSelect={(pageId) => void send({ type: 'previewPage', pageId })} />
        </div>
        <div {...stylex.props(styles.footer)}>
          <PartyButton
            voice="user"
            identityColor={me.color}
            arrow
            fullWidth
            isDisabled={selected === null}
            onPress={() => void send({ type: 'confirmPage' })}
            data-testid="start-coloring"
          >
            {selected === null ? 'Select a page to continue' : 'Start coloring'}
          </PartyButton>
        </div>
      </div>
    </PartyScreen>
  );
}

const styles = stylex.create({
  content: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    // Figma: 16px between the banner, the tabs and the pages.
    gap: spacing.sm,
    flexGrow: 1,
    minHeight: 0,
    // Figma's page list and button are 352px wide, a little wider than the 345px column.
    marginInline: '-3.5px',
  },
  scroller: {
    flexGrow: 1,
    minHeight: 0,
    overflowY: 'auto',
    // The pages scroll under the button; leave room so the last row can scroll clear of it.
    paddingBottom: '68px',
    // Room for the focus ring, which the scrolling box would otherwise clip.
    paddingInline: spacing['2xs'],
    marginInline: `calc(-1 * ${spacing['2xs']})`,
    paddingTop: spacing['2xs'],
    marginTop: `calc(-1 * ${spacing['2xs']})`,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
