// Level-1 food source choice: guidance says build a food source
// (farm OR sea), so either one alone must unlock the food objective.
// AUD-21: a founding farm already stands at genesis, so the farm
// objective completes from the real founding building; the sea-only
// and no-source cases strip the founding food buildings first to
// keep testing the OR law itself.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import type { GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

const NOW = 1_767_225_600_000;
const done = (s: GameState, id: string) =>
  s.objectives.find((o) => o.id === id)?.completed === true;

function stocked(): GameState {
  const fresh = createFreshGameState(NOW, NOW);
  return { ...fresh, warehouse: { ...fresh.warehouse, crops: 150, fish: 150 } };
}

function withoutFoundingFood(s: GameState): GameState {
  return {
    ...s,
    // Strip every AUD-21 founding building back to the old genesis
    // layout, where a first sea was lawful on the empty owned cubes.
    // (117 farm, 119 signal+second shop, 128 mill, 129 food shop,
    // 140 wheat farm, 141 houses2, 142 well+bakery.)
    cubes: s.cubes.map((c) =>
      [117, 119, 128, 129, 140, 141, 142].includes(c.id)
        ? { ...c, themeId: null, secondThemeId: null }
        : c
    ),
  };
}

function place(s: GameState, themeId: 'farm' | 'sea' | 'well'): GameState {
  for (const cube of s.cubes.filter((c) => c.owner === 'player' && !c.themeId)) {
    const after = gameReducer(s, { type: 'PLACE_THEME', cubeId: cube.id, themeId });
    if (after.cubes.find((c) => c.id === cube.id)?.themeId === themeId) return after;
  }
  throw new Error(`no valid plot for ${themeId}`);
}

// Founding farm (AUD-21) completes build_farm on first evaluation.
const founding = gameReducer(stocked(), { type: 'TICK' });
check('founding farm completes build_farm', done(founding, 'build_farm'));
check('founding farm does not complete build_sea', !done(founding, 'build_sea'));
check('founding farm unlocks and completes food objective',
  done(founding, 'hold_30_food'),
  `objectives=${founding.objectives.map((o) => `${o.id}:${o.completed}`).join(',')}`);

const seaOnly = place(withoutFoundingFood(stocked()), 'sea');
check('sea only completes build_sea', done(seaOnly, 'build_sea'));
check('sea only does not complete build_farm', !done(seaOnly, 'build_farm'));
check('sea only unlocks and completes food objective',
  done(seaOnly, 'hold_30_food'),
  `objectives=${seaOnly.objectives.map((o) => `${o.id}:${o.completed}`).join(',')}`);

const noSource = place(withoutFoundingFood(stocked()), 'well');
check('food without a food source does not complete food objective',
  !done(noSource, 'hold_30_food'));

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
