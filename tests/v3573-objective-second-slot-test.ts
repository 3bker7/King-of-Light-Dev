// V3.573: the build_farm / build_sea objectives read slot 0 only,
// so a farm or sea built in a cube's second slot (a real placement
// target) never completed its objective although the placement
// pair-trap guard and the cemetery objective already read both
// slots. The player did what the guidance said and earned nothing.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import type { GameState, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.573', parseFloat(GAME_VERSION.slice(1)) >= 3.573, GAME_VERSION);

const NOW = 1_767_225_600_000;

const FOOD_THEMES = new Set(['farm', 'wheat_farm', 'sea']);
function cleared(): GameState {
  const fresh = createFreshGameState(NOW, NOW);
  return {
    ...fresh,
    objectives: fresh.objectives.map((o) => ({ ...o, completed: false, rewardReady: false })),
    cubes: fresh.cubes.map((c) => ({
      ...c,
      themeId: c.themeId && FOOD_THEMES.has(c.themeId) ? null : c.themeId,
      secondThemeId:
        c.secondThemeId && FOOD_THEMES.has(c.secondThemeId) ? null : c.secondThemeId,
    })),
  };
}

function withSecondSlot(theme: ThemeId): GameState {
  const base = cleared();
  const cube = base.cubes.find((c) => c.owner === 'player' && !c.themeId)!;
  const state: GameState = {
    ...base,
    cubes: base.cubes.map((c) =>
      c.id === cube.id ? { ...c, themeId: 'house' as ThemeId, secondThemeId: theme } : c
    ),
  };
  return hydrateGameState(state as unknown as Record<string, unknown>);
}

const farm = withSecondSlot('farm');
ok('second-slot farm completes build_farm',
  farm.objectives.find((o) => o.id === 'build_farm')?.completed === true,
  JSON.stringify(farm.objectives.find((o) => o.id === 'build_farm')));

const wheat = withSecondSlot('wheat_farm');
ok('second-slot wheat farm completes build_farm',
  wheat.objectives.find((o) => o.id === 'build_farm')?.completed === true);

const sea = withSecondSlot('sea');
ok('second-slot sea completes build_sea',
  sea.objectives.find((o) => o.id === 'build_sea')?.completed === true,
  JSON.stringify(sea.objectives.find((o) => o.id === 'build_sea')));

// Control: no farm/sea anywhere completes neither.
const fresh = hydrateGameState(cleared() as unknown as Record<string, unknown>);
ok('genesis completes neither build objective',
  fresh.objectives.find((o) => o.id === 'build_farm')?.completed !== true &&
  fresh.objectives.find((o) => o.id === 'build_sea')?.completed !== true);

console.log(fails ? `${fails} FAIL` : 'v3573 ok');
if (fails) process.exit(1);
