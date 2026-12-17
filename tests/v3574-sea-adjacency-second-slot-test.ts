// V3.574: sea adjacency read slot 0 only and counted a degraded
// stopped sea. A sea built in a neighbour cube's second slot gave
// no fish-output bonus and no house entertainment, although the
// build_sea objective (V3.573) already reads both slots; a degraded
// sea still granted both although a stopped building serves nobody
// (V3.552 class).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { countAdjacentSeas, getSeaFishOutput } from '../src/game/production';
import { hasSeaAdjacentToHouse } from '../src/game/people';
import type { Cube, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.574', parseFloat(GAME_VERSION.slice(1)) >= 3.574, GAME_VERSION);

const NOW = 1_767_225_600_000;
const fresh = createFreshGameState(NOW, NOW);
// Centre cube with an orthogonal neighbour, both player-owned.
const centre = fresh.cubes.find((c) => c.owner === 'player' && c.row > 0 && c.col > 0 && c.col < 11)!;
const neighbour = fresh.cubes.find(
  (c) => c.row === centre.row && c.col === centre.col + 1
)!;

function scene(neighbourPatch: Partial<Cube>): Cube[] {
  return fresh.cubes.map((c) => {
    if (c.id === centre.id) {
      return { ...c, owner: 'player' as const, themeId: 'house' as ThemeId, secondThemeId: null, degraded: false };
    }
    if (c.id === neighbour.id) {
      return { ...c, owner: 'player' as const, themeId: null, secondThemeId: null, degraded: false, ...neighbourPatch };
    }
    // No other sea/house may leak into the counts.
    return {
      ...c,
      themeId: c.themeId === 'sea' || c.themeId === 'house' ? null : c.themeId,
      secondThemeId:
        c.secondThemeId === 'sea' || c.secondThemeId === 'house' ? null : c.secondThemeId,
    };
  });
}

const centreOf = (cubes: Cube[]) => cubes.find((c) => c.id === centre.id)!;

// Second-slot sea counts for the fish bonus and house entertainment.
const second = scene({ themeId: 'garden' as ThemeId, secondThemeId: 'sea' as ThemeId });
ok('second-slot sea counts adjacent', countAdjacentSeas(second, centreOf(second)) === 1,
  String(countAdjacentSeas(second, centreOf(second))));
ok('second-slot sea raises fish bonus', getSeaFishOutput(second, centreOf(second)).bonusPercent > 0,
  JSON.stringify(getSeaFishOutput(second, centreOf(second))));
ok('second-slot sea entertains house', hasSeaAdjacentToHouse(second) === true);

// Degraded stopped sea grants neither.
const degraded = scene({ themeId: 'sea' as ThemeId, degraded: true });
ok('degraded sea not adjacent', countAdjacentSeas(degraded, centreOf(degraded)) === 0,
  String(countAdjacentSeas(degraded, centreOf(degraded))));
ok('degraded sea no house entertainment', hasSeaAdjacentToHouse(degraded) === false);

// Control: standing slot-0 sea still counts both ways.
const standing = scene({ themeId: 'sea' as ThemeId });
ok('standing sea counts adjacent', countAdjacentSeas(standing, centreOf(standing)) === 1);
ok('standing sea entertains house', hasSeaAdjacentToHouse(standing) === true);

// Control: no sea counts nothing.
const none = scene({});
ok('no sea counts zero', countAdjacentSeas(none, centreOf(none)) === 0);
ok('no sea no entertainment', hasSeaAdjacentToHouse(none) === false);

console.log(fails ? `${fails} FAIL` : 'v3574 ok');
if (fails) process.exit(1);
