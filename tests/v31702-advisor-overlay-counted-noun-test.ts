// V3.1702 — advisor overlay printed one fixed counted form
// for every count («سُلّم 3 وحدة من 5 وحدة», «+3 نقطة»,
// «طاقمك 3 عاملاً»), while Arabic 3-10 takes the plural,
// 2 the dual, 1 the singular and 11-99 the accusative
// singular via the V3.1689 countedNounAr helper.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import { unitsCountAr, pointsCountAr, workersCountAr } from '../src/game/countNounAr';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1702, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31702-advisor-overlay-counted-noun-test.ts'"));

// Helper forms the overlay now prints.
ok('units forms', unitsCountAr(1) === '1 وحدة' && unitsCountAr(2) === '2 وحدتان' &&
  unitsCountAr(3) === '3 وحدات' && unitsCountAr(11) === '11 وحدة', unitsCountAr(3));
ok('points forms', pointsCountAr(1) === '1 نقطة' && pointsCountAr(2) === '2 نقطتان' &&
  pointsCountAr(3) === '3 نقاط' && pointsCountAr(11) === '11 نقطة', pointsCountAr(3));
ok('workers forms', workersCountAr(1) === '1 عامل' && workersCountAr(2) === '2 عاملان' &&
  workersCountAr(3) === '3 عمال' && workersCountAr(11) === '11 عاملًا', workersCountAr(3));

// The overlay face itself: no raw fixed counted form remains,
// and the three counted lines go through the helper.
const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('no raw delivered units', !overlay.includes('{c.deliveredQuantity} وحدة') &&
  !overlay.includes('{c.quantity} وحدة'));
ok('delivered line uses helper',
  overlay.includes('سُلّم {unitsCountAr(c.deliveredQuantity)} من {unitsObjectCountAr(c.quantity)}'));
ok('no raw tax mood points', !overlay.includes('} نقطة`'));
ok('tax mood uses helper', overlay.includes('pointsCountAr(Math.abs(taxMoodDelta))'));
ok('no raw salary workers', !overlay.includes('عاملاً'));
ok('salary workers use helper',
  (overlay.match(/workersCountAr\(salaryFigures\.workers\)/g) ?? []).length >= 2);

// Every touched line stays under 12 words.
for (const line of [
  `سُلّم ${unitsCountAr(3)} من ${unitsCountAr(5)}، ضمان 9 فضة`,
  `طاقمك الحالي ${workersCountAr(3)}:`,
  `طاقمك ${workersCountAr(3)} بـ10 ذهب شهرياً`,
]) {
  ok(`under 12 words: ${line.slice(0, 24)}`, line.split(/\s+/).length < 12, line);
}

// 60 ticks stay sound.
const s = createFreshGameState(1767225600000, 11, createSeededRng(11));
let t = s;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31702 OK ${pass}/${pass}` : `v31702 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
