// V3.1522 — half-silver purses read floored: treasury/bank/palace
// silver settle in copper steps (99.5 max, owner ruling 2026-12-08),
// but formatSilverAr floored the total and the faces floored the
// purse first, so a half silver vanished from the player's face.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { bankIstisnaBlockedLinesAr } from '../src/game/bankView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1522, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31522-half-silver-face-test.ts'"));

ok('half silver alone named', formatSilverAr(0.5) === '0.5 فضة',
  formatSilverAr(0.5));
ok('gold and half silver named',
  formatSilverAr(199.5) === '1 ذهب و99.5 فضة', formatSilverAr(199.5));
ok('whole amounts unchanged',
  formatSilverAr(299) === '2 ذهب و99 فضة' &&
  formatSilverAr(200) === '2 ذهب' && formatSilverAr(0) === '0 فضة');

const lines = bankIstisnaBlockedLinesAr(1000, 1000, 99.5);
ok('istisna face names bank half silver',
  lines[0] === 'ذهب بنك الشعب 1000 ذهب و99.5 فضة', lines.join(' | '));
ok('istisna shortfall names half silver',
  lines.some((l) => l === 'محتاج يزيد 0.5 فضة على الأقل'),
  lines.join(' | '));
ok('istisna lines under 12 words',
  lines.every((l) => l.split(/\s+/).length < 12), lines.join(' | '));

const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('advisor header keeps treasury half silver',
  !advisor.includes('Math.floor(state.treasurySilver'));
const bank = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('palace badge keeps half silver',
  !bank.includes('Math.floor(state.palaceOfPeople.silver'));
const construction = readFileSync('src/game/construction.ts', 'utf8');
ok('construction refusal keeps bank half silver',
  !construction.includes('Math.floor(state.peoplesBank.silver'));
const invest = readFileSync('src/game/citizenInvestmentView.ts', 'utf8');
ok('investment facts keep treasury half silver',
  invest.includes('roundToCopperStep'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31522 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
