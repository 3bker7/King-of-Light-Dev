// V3.1517 — advisor panel header read whole treasury gold only:
// treasury 50 gold + 99 silver showed «الخزنة 50 ذهب» in the hero
// line, hiding the 99 silver in the purse.
import { readFileSync } from 'node:fs';
import { formatSilverAr } from '../src/game/silver';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1517, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31517-advisor-header-treasury-silver-test.ts'"));

const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('header no longer prints whole gold only',
  !advisor.includes('الخزنة {state.gold} ذهب'));
ok('header names treasury gold and silver',
  advisor.includes('الخزنة {formatSilverAr(') &&
  advisor.includes('state.treasurySilver'));
ok('forged purse clamped under one gold',
  advisor.includes('Math.min(99'));
ok('mixed treasury wording exact',
  formatSilverAr(50 * 100 + 99) === '50 ذهب و99 فضة');
ok('whole treasury stays whole gold',
  formatSilverAr(50 * 100) === '50 ذهب');

const headerLine = `الشهر 3 · يوم 5 · الخزنة ${formatSilverAr(50 * 100 + 99)}`;
ok('header line under 12 words',
  headerLine.split(/\s+/).filter(Boolean).length < 12, headerLine);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31517 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
