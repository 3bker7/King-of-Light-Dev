// V3.2904 — Instinct daily sim «مستشار ونصائح» on V3.2898:
// land card showed «-28.500000000000014 ذهب» (raw float
// lastEquity from an older save). Gold on the player's face
// goes through formatGoldAmountAr (copper-exact), never raw.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { formatGoldAmountAr } from '../src/game/silver';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2904',
  Number(GAME_VERSION.replace('V3.', '')) >= 2904, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32904-land-card-decimal-gold-test.ts'"));
ok('broken decimal formats copper-exact',
  formatGoldAmountAr(-28.500000000000014) === '-28 ذهب و50 فضة',
  formatGoldAmountAr(-28.500000000000014));
const insp = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('lastEquity formatted',
  insp.includes('formatGoldAmountAr(selectedCube.privateSolvency.lastEquity)'));
ok('no raw lastEquity gold', !insp.includes('lastEquity} ذهب'));
ok('no raw financingGold gold', !insp.includes('{row.financingGold} ذهب'));
ok('no raw planTotalGold gold', !insp.includes('{row.planTotalGold} ذهب'));
const view = readFileSync('src/game/citizenInvestmentView.ts', 'utf8');
ok('no raw financing line', !view.includes('${financingGold} ذهب'));
ok('no raw stored financing line', !view.includes('${storedFinancingGold} ذهب'));
ok('no raw self contribution line', !view.includes('${selfForAssetGold} ذهب'));
ok('no raw required self line', !view.includes('${requiredSelfForAssetGold} ذهب'));
ok('no raw self shortfall line', !view.includes('${selfShortfallGold} ذهب'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
