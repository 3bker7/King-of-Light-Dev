// V3.1518 — palace badge in bank face read whole palace gold only:
// palace 50 gold + 99 silver showed «50 ذهب», hiding the 99 silver
// that bankView lines already name.
import { readFileSync } from 'node:fs';
import { formatSilverAr } from '../src/game/silver';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1518, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31518-palace-badge-silver-test.ts'"));

const bank = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('badge no longer prints whole palace gold only',
  !bank.includes('{state.palaceOfPeople.gold} ذهب'));
ok('badge names palace gold and silver',
  bank.includes('formatSilverAr(') &&
  bank.includes('state.palaceOfPeople.silver'));
ok('forged palace purse clamped under one gold',
  bank.includes('Math.min(99'));
ok('mixed palace wording exact',
  formatSilverAr(50 * 100 + 99) === '50 ذهب و99 فضة');
ok('whole palace stays whole gold',
  formatSilverAr(50 * 100) === '50 ذهب');
ok('badge line under 12 words',
  formatSilverAr(50 * 100 + 99).split(/\s+/).length < 12);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31518 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
