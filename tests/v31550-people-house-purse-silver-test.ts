// V3.1550 — a citizen's silver purse settles in half-silver steps
// to 99.5 beside whole-gold wealth, and his card names both, but
// the People's House row named whole gold alone: a citizen holding
// 0 gold + 99.5 silver read «0 ذهب», hiding his whole purse.
import { readFileSync } from 'node:fs';
import { peopleHouseView } from '../src/game/houses';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1550, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31550-people-house-purse-silver-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const opts = { query: '', filter: 'all' as const, page: 0, pageSize: 50, totalMonths: base.totalMonths };

const rowOf = (wealth: number, wageSilver: number) => {
  const c = { ...base.citizens[0], wealth, wageSilver };
  return peopleHouseView([c], base.cubes, opts).rows[0] as any;
};

ok('silver-only purse named, not zero gold',
  rowOf(0, 99.5).wealthAr === '99.5 فضة', rowOf(0, 99.5).wealthAr);
ok('gold and silver named together',
  rowOf(20, 99.5).wealthAr === '20 ذهب و99.5 فضة', rowOf(20, 99.5).wealthAr);
ok('whole wealth stays whole gold',
  rowOf(20, 0).wealthAr === '20 ذهب', rowOf(20, 0).wealthAr);
ok('forged purse clamped at 99.5',
  rowOf(20, 999).wealthAr === '20 ذهب و99.5 فضة', rowOf(20, 999).wealthAr);
ok('half silver alone named',
  rowOf(0, 0.5).wealthAr === '0.5 فضة', rowOf(0, 0.5).wealthAr);

const overlay = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('people house row shows wealth line', overlay.includes('{row.wealthAr}'));
ok('gold-only row gone', !overlay.includes('{c.wealth} ذهب'));

for (const text of [rowOf(0, 99.5).wealthAr, rowOf(20, 99.5).wealthAr]) {
  ok('line under 12 words',
    String(text).split(/\s+/).filter(Boolean).length < 12, text);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31550 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
