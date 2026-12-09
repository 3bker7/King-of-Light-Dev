// Food-shortage causes must survive save/load: the advisor reads
// lastMonthStats.foodShortageCauses + foodShortageCauseRoots, so
// sanitizeLastMonthStats dropping them silently erases the recorded
// reason (and its deep-link root) after any reload.
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';

let pass = 0; let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

const s = createFreshGameState(2002);
s.lastMonthStats = {
  ...s.lastMonthStats,
  unmetFood: 7,
  foodShortageCauses: ['لا قمح في السوق', 'لا نقطة بيع'],
  foodShortageCauseRoots: ['wheat_farm', null],
};
const restored = hydrateGameState(serializeGameState(s, 1_700_000_000_000));
check('causes survive save/load',
  JSON.stringify(restored.lastMonthStats.foodShortageCauses) === JSON.stringify(['لا قمح في السوق', 'لا نقطة بيع']),
  JSON.stringify(restored.lastMonthStats.foodShortageCauses));
check('cause roots survive save/load, index-aligned',
  JSON.stringify(restored.lastMonthStats.foodShortageCauseRoots) === JSON.stringify(['wheat_farm', null]),
  JSON.stringify(restored.lastMonthStats.foodShortageCauseRoots));

// Forged/malformed entries are bounded, never trusted raw.
const forged = createFreshGameState(2002);
(forged.lastMonthStats as Record<string, unknown>).foodShortageCauses =
  Array.from({ length: 50 }, (_, i) => `سبب ${i}`);
(forged.lastMonthStats as Record<string, unknown>).foodShortageCauseRoots =
  Array.from({ length: 50 }, () => 'not_a_theme');
const restoredForged = hydrateGameState(serializeGameState(forged, 1_700_000_000_000));
check('forged causes capped at 6',
  (restoredForged.lastMonthStats.foodShortageCauses ?? []).length <= 6,
  String(restoredForged.lastMonthStats.foodShortageCauses?.length));
check('forged roots dropped to null, alignment kept',
  (restoredForged.lastMonthStats.foodShortageCauseRoots ?? []).every((r) => r === null) &&
  (restoredForged.lastMonthStats.foodShortageCauseRoots ?? []).length ===
    (restoredForged.lastMonthStats.foodShortageCauses ?? []).length,
  JSON.stringify(restoredForged.lastMonthStats.foodShortageCauseRoots));

console.log(`${pass}/${pass + fail}`);
if (fail) process.exit(1);
