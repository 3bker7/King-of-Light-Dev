// V3.608: a degraded (stopped, unpaid upkeep) house beside a
// standing sea still granted the sea-adjacency entertainment bonus.
// V3.574 made the SEA side standing-only; the HOUSE side never got
// the same law — a stopped house serves nobody (V3.552 class), so
// it must not earn the bonus either.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getEntertainmentBreakdown, hasSeaAdjacentToHouse } from '../src/game/people';
import type { Cube, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.608', parseFloat(GAME_VERSION.slice(1)) >= 3.608, GAME_VERSION);

const NOW = 1_767_225_600_000;
const fresh = createFreshGameState(NOW, NOW);
const centre = fresh.cubes.find((c) => c.owner === 'player' && c.row > 0 && c.col > 0 && c.col < 11)!;
const neighbour = fresh.cubes.find(
  (c) => c.row === centre.row && c.col === centre.col + 1
)!;

function scene(centrePatch: Partial<Cube>): Cube[] {
  return fresh.cubes.map((c) => {
    if (c.id === centre.id) {
      return { ...c, owner: 'player' as const, themeId: 'house' as ThemeId, secondThemeId: null, degraded: false, ...centrePatch };
    }
    if (c.id === neighbour.id) {
      return { ...c, owner: 'player' as const, themeId: 'sea' as ThemeId, secondThemeId: null, degraded: false };
    }
    return {
      ...c,
      themeId: c.themeId === 'sea' || c.themeId === 'house' ? null : c.themeId,
      secondThemeId:
        c.secondThemeId === 'sea' || c.secondThemeId === 'house' ? null : c.secondThemeId,
    };
  });
}

// Degraded stopped house beside a standing sea: no bonus.
const degradedHouse = scene({ degraded: true });
ok('degraded house no sea adjacency', hasSeaAdjacentToHouse(degradedHouse) === false);
ok('degraded house no sea entertainment',
  getEntertainmentBreakdown(degradedHouse, fresh.warehouse).seaAdjacent === false);

// Degraded second-slot house beside a standing sea: no bonus.
const degradedSecond = scene({ themeId: 'garden' as ThemeId, secondThemeId: 'house' as ThemeId, degraded: true });
ok('degraded second-slot house no sea adjacency', hasSeaAdjacentToHouse(degradedSecond) === false);

// Control: standing house beside standing sea still earns it.
const standing = scene({});
ok('standing house sea adjacency', hasSeaAdjacentToHouse(standing) === true);
ok('standing house sea entertainment',
  getEntertainmentBreakdown(standing, fresh.warehouse).seaAdjacent === true);

// Control: standing second-slot house still earns it.
const standingSecond = scene({ themeId: 'garden' as ThemeId, secondThemeId: 'house' as ThemeId });
ok('standing second-slot house sea adjacency', hasSeaAdjacentToHouse(standingSecond) === true);

console.log(fails ? `${fails} FAIL` : 'v3608 ok');
if (fails) process.exit(1);
