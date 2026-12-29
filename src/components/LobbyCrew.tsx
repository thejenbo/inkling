import * as stylex from '@stylexjs/stylex';

import type { CrewMember } from '../crew';
import { RULES } from '../party';
import { NameSplotch, openSplotches } from './NameSplotch';

/**
 * The lobby's four splotches (Figma "Party Card - Lobby"): one per place, scattered as in Figma, each player's name
 * on their color in their own splotch shape, and a "?" outline for each open place. Decorative: the top bar's legend already names the crew.
 */
export function LobbyCrew({ players }: { players: readonly CrewMember[] }) {
  // Each player shows their own splotch; open places take shapes nobody here has.
  const open = openSplotches(
    players.map((p) => p.splotch),
    RULES.maxPlayers - players.length,
  );
  return (
    <div {...stylex.props(styles.area)} aria-hidden="true" data-testid="lobby-crew">
      {Array.from({ length: RULES.maxPlayers }, (_, place) => {
        const player = players[place];
        return (
          <div key={player?.id ?? `open-${place}`} {...stylex.props(styles.place, places[place], !player && openPlaces[place])}>
            <NameSplotch
              size="medium"
              shape={player ? player.splotch : open[place - players.length]!}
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
    // Shorter on short screens (SHORT_SCREEN in src/hooks/useMediaQuery.ts), so the lobby fits without scrolling.
    height: { default: '305px', '@media (max-height: 800px)': '270px' },
  },
  place: {
    position: 'absolute',
    // Short screens: a little smaller, as well as closer together, so they never touch whichever shapes land where.
    transform: { default: 'none', '@media (max-height: 800px)': 'scale(0.9)' },
  },
});

// Positions inside the 284 × 305 area, from Figma. Splotches may hang over its edges, as in the design. On short
// screens the area is 270px tall: the splotches move closer together and are drawn at 0.9 size, which keeps at least
// about 15px between any two of them whichever player's shape is in which place (they touched in the 2026-12-29
// playtest; Figma's full-size spacing leaves at least about 13px).
const SHORT = '@media (max-height: 800px)';
const placeStyles = stylex.create({
  a: { left: '-1px', top: 0 },
  b: { left: '126px', top: { default: '31px', [SHORT]: '27px' } },
  c: { left: '-20px', top: { default: '134px', [SHORT]: '124px' } },
  d: { left: '116px', top: { default: '190px', [SHORT]: '159px' } },
  bOpen: { top: { default: '36px', [SHORT]: '32px' } },
});
const places = [placeStyles.a, placeStyles.b, placeStyles.c, placeStyles.d];
const openPlaces = [null, placeStyles.bOpen, null, null];
