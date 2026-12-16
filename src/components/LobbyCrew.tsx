import * as stylex from '@stylexjs/stylex';

import type { CrewMember } from '../crew';
import { RULES } from '../party';
import { NameSplotch, splotchForSeat } from './NameSplotch';

/**
 * The lobby's four splotches (Figma "Party Card - Lobby"): one per place, scattered as in Figma, each player's name
 * on their color, and a "?" outline for each open place. Decorative: the top bar's legend already names the crew.
 */
export function LobbyCrew({ players }: { players: readonly CrewMember[] }) {
  return (
    <div {...stylex.props(styles.area)} aria-hidden="true" data-testid="lobby-crew">
      {Array.from({ length: RULES.maxPlayers }, (_, place) => {
        const player = players[place];
        return (
          <div key={player?.id ?? `open-${place}`} {...stylex.props(styles.place, places[place], !player && openPlaces[place])}>
            <NameSplotch
              size="medium"
              shape={splotchForSeat(place)}
              label={player ? player.name : null}
              identityColor={player?.color}
            />
          </div>
        );
      })}
    </div>
  );
}

const styles = stylex.create({
  area: {
    position: 'relative',
    width: '100%',
    height: '305px',
  },
  place: { position: 'absolute' },
});

// Positions inside the 284 × 305 area, from Figma. Splotches may hang over its edges, as in the design.
const placeStyles = stylex.create({
  a: { left: '-1px', top: 0 },
  b: { left: '126px', top: '31px' },
  c: { left: '-20px', top: '134px' },
  d: { left: '116px', top: '190px' },
  bOpen: { top: '36px' },
});
const places = [placeStyles.a, placeStyles.b, placeStyles.c, placeStyles.d];
const openPlaces = [null, placeStyles.bOpen, null, null];
