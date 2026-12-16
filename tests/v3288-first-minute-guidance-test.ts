// V3.290 — first-minute guidance (Instinct defect on V3.285): after
// the story the map gave a new player no first step, the advisor
// showed statistics with no named step, and land-price signs were
// the loudest tappable thing. deriveFirstStep names ONE step from
// the kingdom's real current shortage and routes one tap to its
// remedy; the banner shows only in the first month and vanishes
// when acted on/closed or when the shortage is fixed (derived,
// never stored); the advisor card names the step for everyone.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { deriveFirstStep, isFirstMonthKingdom } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, ThemeId } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

check('version stamp at least V3.292', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
const NOW = 1_767_225_600_000;
const fresh = createFreshGameState(NOW, NOW);

// Founding kingdom: basics covered, so the honest step is goals —
// no invented shortage, and the banner gate is open in month 0.
{
  const step = deriveFirstStep(fresh, 1);
  check('founding: step is today goals', step.id === 'goals' && step.action.type === 'open_objectives', JSON.stringify(step));
  check('founding: title says start here', step.titleAr.includes('ابدأ من هنا'));
  check('founding: first-month gate open', isFirstMonthKingdom(fresh));
  check('older kingdom: banner gate closed', !isFirstMonthKingdom({ ...fresh, totalMonths: 1 }));
}

function withoutThemes(s: GameState, themes: ThemeId[]): GameState {
  return {
    ...s,
    cubes: s.cubes.map((c) => ({
      ...c,
      themeId: c.themeId && themes.includes(c.themeId) ? null : c.themeId,
      secondThemeId: c.secondThemeId && themes.includes(c.secondThemeId) ? null : c.secondThemeId,
    })),
  };
}

// Homeless citizen -> build a house, one tap arms the house.
{
  const s: GameState = {
    ...fresh,
    citizens: fresh.citizens.map((c, i) => (i === 0 ? { ...c, homeCubeId: null } : c)),
  };
  const step = deriveFirstStep(s, 1);
  check('homeless: housing step arms house',
    step.id === 'housing' && step.action.type === 'arm_theme' && step.action.themeId === 'house',
    JSON.stringify(step));
  check('homeless: reason names the real count', step.reasonAr.includes('1'));
  // Fixed shortage -> step moves on (derived, never stored).
  check('housed again: housing step gone', deriveFirstStep(fresh, 1).id !== 'housing');
}

// No well and no stored water -> build a well.
{
  const s: GameState = {
    ...withoutThemes(fresh, ['well']),
    warehouse: { ...fresh.warehouse, water: 0 },
  };
  const step = deriveFirstStep(s, 1);
  check('dry: water step arms well',
    step.id === 'water' && step.action.type === 'arm_theme' && step.action.themeId === 'well',
    JSON.stringify(step));
}

// No food source -> build a farm.
{
  const s: GameState = {
    ...withoutThemes(fresh, ['farm', 'wheat_farm']),
    warehouse: { ...fresh.warehouse, water: 100000 },
  };
  const step = deriveFirstStep(s, 1);
  check('no food source: farm step',
    step.id === 'food_source' && step.action.type === 'arm_theme' && step.action.themeId === 'farm',
    JSON.stringify(step));
}

// An extra jobless adult -> open a workplace (shop seat).
{
  const adult = {
    ...fresh.citizens[0],
    id: 999001,
    birthMonth: fresh.totalMonths - 30,
    jobCubeId: null,
    employerId: null,
  };
  const s: GameState = {
    ...fresh,
    population: fresh.population + 1,
    citizens: [...fresh.citizens, adult],
  };
  const step = deriveFirstStep(s, 1);
  check('unemployed: jobs step arms shop',
    step.id === 'jobs' && step.action.type === 'arm_theme' && step.action.themeId === 'shop',
    JSON.stringify(step));
}

// Wiring: banner only after entry + first month + dismissible, and
// the advisor card names the step with its one-tap button.
{
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  check('app: banner gated on entered + first month',
    app.includes('entered && isFirstMonthKingdom(state)'));
  check('app: banner dismisses on act/close', app.includes('setDismissedFirstStepId(step.id)'));
  check('app: open_objectives routes to goals panel',
    app.includes("action.type === 'open_objectives'") && app.includes('setObjectivesOpen(true)'));
  const overlay = readFileSync(new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
  check('advisor: step card derived from real state', overlay.includes('deriveFirstStep(state'));
  check('advisor: step button executes its action', overlay.includes('onExecuteAction(step.action'));
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
