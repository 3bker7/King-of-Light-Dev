// V3.1615 — istisna full-repay exact treasury face: the refusal and
// its bank card line still read raw treasurySilver after V3.1613
// clamped the loan/buyback faces. Forged silver (10000) named
// «ذهبك 100 ذهب» and hid the real shortfall behind the whole-gold
// line, negative silver inflated the shortfall and named negative
// gold, NaN named «0 فضة» with the whole-gold line. Both faces must
// use treasuryExactGold (forged clamped 99.5, NaN zero); the
// whole-gold repay gate itself is untouched. Display only.
import { readFileSync } from 'node:fs';
import { executeRepayIstisnaFull } from '../src/game/construction';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1615, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31615-istisna-exact-treasury-test.ts'"));

const stateWith = (gold: number, treasurySilver: number, remaining: number) =>
  ({
    gold,
    treasurySilver,
    constructionIstisna: {
      status: 'active', principal: 100, margin: 10,
      repayable: 100 + remaining, paidSoFar: 100,
      deferredDue: 0, missedCount: 0, monthsElapsed: 1,
      settledContracts: 0, pledgedCubeId: null,
    },
  } as unknown as GameState);

// Forged silver clamped at 99.5: 0 gold + 99.5 silver vs 10.5 owed
// lacks 9 gold + 50.5 silver, never «ذهبك 100 ذهب» + whole-gold line.
const forged = executeRepayIstisnaFull(stateWith(0, 10000, 10.5));
ok('forged still refuses (gate untouched)', !forged.success);
ok('forged treasury clamped exact',
  (forged.errorAr ?? '').includes('ذهبك 99.5 فضة'), forged.errorAr);
ok('forged real shortfall named',
  (forged.errorAr ?? '').includes('ينقصك 9 ذهب و50.5 فضة'), forged.errorAr);
ok('forged no whole-gold cover lie',
  !(forged.errorAr ?? '').includes('السداد بذهب كامل'), forged.errorAr);

// Negative silver counts as zero, never negative gold / inflated lack.
const negative = executeRepayIstisnaFull(stateWith(10, -5000, 10.5));
ok('negative silver zero treasury',
  (negative.errorAr ?? '').includes('ذهبك 10 ذهب'), negative.errorAr);
ok('negative silver exact shortfall',
  (negative.errorAr ?? '').includes('ينقصك 50 فضة'), negative.errorAr);
ok('negative no negative amount',
  !(negative.errorAr ?? '').includes('-'), negative.errorAr);

// NaN silver counts as zero.
const nan = executeRepayIstisnaFull(stateWith(10, NaN, 10.5));
ok('NaN silver zero treasury',
  (nan.errorAr ?? '').includes('ذهبك 10 ذهب'), nan.errorAr);
ok('NaN silver exact shortfall',
  (nan.errorAr ?? '').includes('ينقصك 50 فضة'), nan.errorAr);

// Legit silver-covered shape unchanged: whole-gold blocker named.
const covered = executeRepayIstisnaFull(stateWith(10, 99.5, 10.5));
ok('covered still refuses', !covered.success);
ok('covered names whole-gold blocker',
  (covered.errorAr ?? '').includes('السداد بذهب كامل، زوّد ذهبك'), covered.errorAr);
ok('covered treasury exact',
  (covered.errorAr ?? '').includes('10 ذهب و99.5 فضة'), covered.errorAr);

// Real shortfall exact: 10 gold + 20 silver vs 12.5 = 2.3 short.
const short = executeRepayIstisnaFull(stateWith(10, 20, 12.5));
ok('real shortfall exact',
  (short.errorAr ?? '').includes('ينقصك 2 ذهب و30 فضة'), short.errorAr);

ok('refusal lines under 12 words',
  [forged, negative, nan, covered, short].every((r) =>
    (r.errorAr ?? '').split('\n').every((l) => words(l) < 12)),
  forged.errorAr);

// Card line: istisna line must use the clamped exact treasury,
// never the raw silver subtraction.
const overlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('overlay istisna line exact treasury',
  overlay.includes('owed - treasuryExactGold(state.gold, state.treasurySilver) > 0'),
  'overlay istisna line still raw');
ok('overlay no raw treasurySilver subtraction',
  !overlay.includes('(state.treasurySilver ?? 0) / 100'),
  'overlay still subtracts raw treasurySilver');
const construction = readFileSync('src/game/construction.ts', 'utf8');
ok('construction refusal exact treasury',
  construction.includes('treasuryExactGold(state.gold, state.treasurySilver)'),
  'construction refusal still raw');

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31615 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
