// Level-1 food source choice: guidance says build a food source
// (farm OR sea), so either one alone must unlock the food objective.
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

function playerWithFood(themeId: 'farm' | 'sea' | 'well'): GameState {
  const fresh = createFreshGameState(NOW, NOW);
  const stocked: GameState = {
    ...fresh,
    warehouse: { ...fresh.warehouse, crops: 150, fish: 150 },
  };
  // A player picks a plot where placement is actually allowed.
  for (const cube of fresh.cubes.filter((c) => c.owner === 'player' && !c.themeId)) {
    const after = gameReducer(stocked, {
      type: 'PLACE_THEME',
      cubeId: cube.id,
      themeId,
    });
    if (after.cubes.find((c) => c.id === cube.id)?.themeId === themeId) {
      return after;
    }
  }
  throw new Error(`no valid plot for ${themeId}`);
}

const farmOnly = playerWithFood('farm');
check('farm only completes build_farm', done(farmOnly, 'build_farm'));
check('farm only does not complete build_sea', !done(farmOnly, 'build_sea'));
check(
  'farm only unlocks and completes food objective',
  done(farmOnly, 'hold_30_food'),
  `objectives=${farmOnly.objectives.map((o) => `${o.id}:${o.completed}`).join(',')}`
);

const seaOnly = playerWithFood('sea');
check('sea only completes build_sea', done(seaOnly, 'build_sea'));
check('sea only does not complete build_farm', !done(seaOnly, 'build_farm'));
check(
  'sea only unlocks and completes food objective',
  done(seaOnly, 'hold_30_food'),
  `objectives=${seaOnly.objectives.map((o) => `${o.id}:${o.completed}`).join(',')}`
);

const noSource = playerWithFood('well');
check(
  'food without a food source does not complete food objective',
  !done(noSource, 'hold_30_food')
);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
