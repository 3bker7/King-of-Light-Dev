// Objective display truth: a locked objective must never look complete.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { objectiveDisplay } from '../src/game/objectiveDisplay';
import type { GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

const NOW = 1_767_225_600_000;
const obj = (s: GameState, id: string) => s.objectives.find((o) => o.id === id)!;
const disp = (s: GameState, id: string) => objectiveDisplay(s, obj(s, id));

function playerWith(themeId: 'farm' | 'sea', food: number): GameState {
  const fresh = createFreshGameState(NOW, NOW);
  const stocked: GameState = {
    ...fresh,
    warehouse: { ...fresh.warehouse, crops: food, fish: food },
  };
  for (const cube of fresh.cubes.filter((c) => c.owner === 'player' && !c.themeId)) {
    const after = gameReducer(stocked, { type: 'PLACE_THEME', cubeId: cube.id, themeId });
    if (after.cubes.find((c) => c.id === cube.id)?.themeId === themeId) return after;
  }
  throw new Error(`no valid plot for ${themeId}`);
}

// Locked satisfaction: genesis satisfaction is above target, but the
// food prerequisite is not done — real progress, clearly locked.
const fresh = createFreshGameState(NOW, NOW);
const lockedSat = disp(fresh, 'reach_60_satisfaction');
check('satisfaction above target but locked', lockedSat.status === 'locked', JSON.stringify(lockedSat));
check('locked label is Arabic', lockedSat.statusAr === 'مقفل');
check('locked progress is real, not clipped to 60/60',
  lockedSat.progressText === `رضاك ${fresh.satisfaction} من 100، والهدف 60 من 100`, lockedSat.progressText ?? 'null');
check('locked prerequisite named in Arabic',
  !!lockedSat.prerequisiteAr?.includes('يتطلب أولًا') && !!lockedSat.prerequisiteAr?.includes('اجمع 150'),
  lockedSat.prerequisiteAr ?? 'null');
check('locked visual progress bar is empty, not full', lockedSat.progressFraction === 0);
check('build objectives start available',
  disp(fresh, 'build_farm').status === 'available' && disp(fresh, 'build_sea').status === 'available');
const lockedFood = disp(fresh, 'hold_30_food');
check('food locked until farm OR sea',
  lockedFood.status === 'locked' && !!lockedFood.prerequisiteAr?.includes('مزرعة') && !!lockedFood.prerequisiteAr?.includes('بحر'),
  JSON.stringify(lockedFood));

// Farm OR sea each unlock food; partial food is in progress.
for (const theme of ['farm', 'sea'] as const) {
  const partial = playerWith(theme, 50);
  const food = disp(partial, 'hold_30_food');
  check(`${theme} only: food in progress with real progress`,
    food.status === 'in_progress' && food.statusAr === 'جارٍ' && food.progressText === 'طعامك 100 وحدة من 150 وحدة',
    JSON.stringify(food));
  check(`${theme} only: satisfaction still locked`,
    disp(partial, 'reach_60_satisfaction').status === 'locked');
  const doneState = playerWith(theme, 150);
  check(`${theme} only: food and satisfaction complete`,
    disp(doneState, 'hold_30_food').status === 'completed' &&
    disp(doneState, 'reach_60_satisfaction').status === 'completed' &&
    disp(doneState, 'reach_60_satisfaction').statusAr === 'مكتمل');
}

// Available vs in-progress on a numeric level-2 objective.
const level2: GameState = { ...fresh, level: 2, population: 0 };
check('zero progress is available',
  disp(level2, 'reach_25_pop').status === 'available' &&
  disp(level2, 'reach_25_pop').statusAr === 'متاح' &&
  disp(level2, 'reach_25_pop').progressText === '0 مواطن من 25 مواطنًا');
const growing: GameState = { ...level2, population: 10 };
check('partial progress is in progress',
  disp(growing, 'reach_25_pop').status === 'in_progress' &&
  disp(growing, 'reach_25_pop').progressText === '10 مواطنين من 25 مواطنًا');

// Old save: no personalGoal, objectives in the old shape — hydrate
// must keep display truthful instead of crashing or faking completion.
const oldSave: any = JSON.parse(JSON.stringify(fresh));
delete oldSave.personalGoal;
oldSave.objectives = oldSave.objectives.map((o: any) => ({
  id: o.id, level: o.level, completed: false, rewardGold: o.rewardGold,
}));
const hydrated = hydrateGameState(oldSave);
const oldSat = disp(hydrated, 'reach_60_satisfaction');
check('old save: locked satisfaction stays locked with real progress',
  oldSat.status === 'locked' && oldSat.progressText === `رضاك ${hydrated.satisfaction} من 100، والهدف 60 من 100`,
  JSON.stringify(oldSat));

// The panel actually renders the derived status + prerequisite.
const ui = readFileSync(new URL('../src/components/Objectives.tsx', import.meta.url), 'utf8');
check('panel renders status and prerequisite',
  ui.includes('objectiveDisplay') && ui.includes('statusAr') && ui.includes('prerequisiteAr'));
check('panel no longer clips satisfaction progress',
  !ui.includes('Math.min(state.satisfaction'));
check('panel renders visual progress fraction', ui.includes('progressFraction'));

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
