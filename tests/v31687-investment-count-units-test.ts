// V3.1687 — investment/private-land counts printed bare
// («سقف الأراضي الخاصة ممتلئ (2/2)», «باقي 3», «عنده 2 »)
// with no unit named, while neighbouring lines name «شهر»
// and «قطعة». Name every unit. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1687, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31687-investment-count-units-test.ts'"));

const view = readFileSync('src/game/citizenInvestmentView.ts', 'utf8');
ok('request cap names plots',
  view.includes('سقف الأراضي الخاصة ممتلئ: ${plotsCountAr(countPrivatePlots(state.cubes))} من ${plotsCountAr(getPrivatePlotCap(state.cubes))}'));
ok('request months left names month',
  view.includes('عمر الطلب ${monthsCountAr(requestAgeMonths)}، باقي ${monthsCountAr(requestMonthsLeft)}'));
ok('no bare request counts',
  !view.includes('ممتلئ (${countPrivatePlots') &&
  !view.includes('باقي ${requestMonthsLeft}`'));

const land = readFileSync('src/game/privateLand.ts', 'utf8');
ok('practice months name month',
  land.includes('(عنده ${monthsCountAr(practiceMonths)})'));
ok('outlook cap names plots',
  land.includes('سقف الأراضي الخاصة ممتلئ: ${plotsCountAr(privatePlots)} من ${plotsCountAr(privatePlotCap)}'));
ok('no bare outlook counts',
  !land.includes('ممتلئ (${privatePlots}') &&
  !land.includes('(عنده ${practiceMonths} )'));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31687 OK ${pass}/${pass}` : `v31687 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
