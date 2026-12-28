// V3.2399 — building info card wage truth (floor + premium).
// Audit GO: the pre-purchase card quoted the raw WAGE_BY_THEME
// table (farm 10 x2 = 20 gold/month) while settlement pays
// flooredWage with the genesis floor 12 (daily 24, monthly
// crewAdvanceGold 30 with the 25% premium) — 11 staffed
// themes tabled at 10 all understated the bill at decision
// time. Fix: getBuildingInfo takes the live wage context
// (minimumWageGold, salaryMode, wageFactor) and quotes with
// the same flooredWage/crewAdvanceGold payroll uses; the
// card names the monthly premium so the equation stays
// true. No economy number moves — display only.
// Choice recorded (Ahmed rule): quote the real bill over
// labelling the raw table "base before floor" (truthful but
// hides the player's actual monthly cost).
import { readFileSync } from 'node:fs';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { GENESIS_MINIMUM_WAGE_GOLD, THEMES, WAGE_BY_THEME } from '../src/game/constants';
import { crewAdvanceGold, flooredWage } from '../src/game/payroll';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2399', Number(GAME_VERSION.replace('V3.', '')) >= 2399, GAME_VERSION);
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  run.includes('v32399-building-card-wage-floor-test.ts'));

// Root: farm table 10, floor 12 — raw quote understates.
ok('farm table wage below genesis floor',
  (WAGE_BY_THEME.farm ?? 0) === 10 && GENESIS_MINIMUM_WAGE_GOLD === 12);
const farm = getBuildingInfo('farm')!;
ok('default card wage floored to 12', farm.wagePerWorker === 12,
  String(farm.wagePerWorker));
ok('default daily bill 24 not raw 20',
  farm.monthlyWage === 24 && farm.workers === 2,
  String(farm.monthlyWage));
ok('default no premium flag', farm.monthlyPremium === false);

const farmMonthly = getBuildingInfo('farm', {
  minimumWageGold: 12, salaryMode: 'monthly',
})!;
ok('monthly bill = crewAdvanceGold(12,2) = 30',
  farmMonthly.monthlyWage === crewAdvanceGold(12, 2) &&
  farmMonthly.monthlyWage === 30, String(farmMonthly.monthlyWage));
ok('monthly premium flagged', farmMonthly.monthlyPremium === true);

const farmRaised = getBuildingInfo('farm', {
  minimumWageGold: 15, salaryMode: 'daily',
})!;
ok('raised floor 15 quoted', farmRaised.wagePerWorker === 15 &&
  farmRaised.monthlyWage === 30, String(farmRaised.monthlyWage));

const farmPressure = getBuildingInfo('farm', {
  minimumWageGold: 12, salaryMode: 'daily', wageFactor: 2,
})!;
ok('wage pressure factor quoted',
  farmPressure.wagePerWorker === flooredWage(10, 12, 2) &&
  farmPressure.wagePerWorker === 20, String(farmPressure.wagePerWorker));

// Every staffed theme: default quote == floored table wage.
let staffed = 0, truthful = 0;
for (const id of Object.keys(THEMES) as ThemeId[]) {
  const def = THEMES[id];
  if (def.category === null || def.workers <= 0) continue;
  staffed++;
  const info = getBuildingInfo(id)!;
  const wage = flooredWage(WAGE_BY_THEME[id] ?? 0, GENESIS_MINIMUM_WAGE_GOLD);
  if (info.wagePerWorker === wage &&
      info.monthlyWage === wage * def.workers) truthful++;
}
ok('every staffed card quotes floored wage',
  staffed > 0 && truthful === staffed, `${truthful}/${staffed}`);

// Card + App wiring: live context passed, premium named.
const card = readFileSync('src/components/BuildingInfoCard.tsx', 'utf8');
ok('card takes wage context prop', card.includes('wageContext'));
ok('card names monthly premium', card.includes('علاوة شهرية'));
ok('card formats gold amounts', card.includes('formatGoldAmountAr'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('app passes live minimum wage',
  app.includes('minimumWageGold: state.minimumWageGold'));
ok('app passes live salary mode',
  app.includes('salaryMode: state.salarySystem.mode'));
ok('app passes live wage factor',
  app.includes('wageFactorFor(state.wagePressure?.factors, infoTheme)'));

// Portrait 390x844 + landscape 844x390 models: card panel
// classes unchanged by this slice (wage line only).
ok('card panel capped both orientations',
  card.includes('max-lg:max-h-[calc(100dvh-152px)]') ||
  card.includes('max-h-[calc(100dvh-152px)]'));

// One-minute simulation: 60 one-second ticks, bounded state.
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100 &&
  Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
