// V3.1519 — istisna blocked face read whole bank gold only:
// bank 1000 gold + 99 silver showed «ذهب بنك الشعب 1000 ذهب» and
// «محتاج يزيد 1 ذهب» though the exact shortfall is 1 silver.
import { readFileSync } from 'node:fs';
import { bankIstisnaBlockedLinesAr } from '../src/game/bankView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1519, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31519-istisna-blocked-silver-test.ts'"));

const lines = (bankIstisnaBlockedLinesAr as any)(1000, 1000, 99) as string[];
ok('blocked lines name bank gold and silver',
  lines.some((l) => l.includes('1000 ذهب و99 فضة')), lines.join(' | '));
ok('shortfall named as 1 silver not 1 gold',
  lines.some((l) => l.includes('يزيد 1 فضة')) &&
  !lines.some((l) => l.includes('يزيد 1 ذهب')), lines.join(' | '));
const whole = (bankIstisnaBlockedLinesAr as any)(400, 1000, 0) as string[];
ok('whole shortfall stays gold',
  whole.some((l) => l.includes('يزيد 601 ذهب')), whole.join(' | '));
const forged = (bankIstisnaBlockedLinesAr as any)(1000, 1000, 9999) as string[];
// V3.1522: purse settles in half-silver steps, clamp is 99.5.
ok('forged purse clamped under one gold',
  forged.some((l) => l.includes('99.5 فضة')) &&
  forged.some((l) => l.includes('يزيد 0.5 فضة')), forged.join(' | '));
ok('every line under 12 words',
  [...lines, ...whole].every((l) => l.split(/\s+/).length < 12));

const overlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('overlay passes bank silver purse',
  overlay.includes('state.peoplesBank.silver'));
const construction = readFileSync('src/game/construction.ts', 'utf8');
ok('activation refusal names silver shortfall',
  construction.includes('peoplesBank.silver') &&
  !construction.includes('ينقص ${BANK_RESERVE_FLOOR + 1 - bankGold}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31519 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
