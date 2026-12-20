// V3.1610 — istisna full-repay shortfall face: when treasury silver
// covers the remaining price but whole gold alone does not, the
// refusal named a NEGATIVE shortfall («ينقصك -49.5 فضة») and the
// bank overlay shortfall line did the same («ناقصك -49.5 فضة»).
// The face must name the real blocker (whole gold) and never a
// negative amount; the repay gate itself is untouched.
import { readFileSync } from 'node:fs';
import { executeRepayIstisnaFull } from '../src/game/construction';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { checkGrammar } from '../src/game/grammarGate';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1610, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31610-istisna-shortfall-silver-test.ts'"));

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

// Silver covers (10 gold + 99.5 silver >= 10.5 owed), whole gold does not.
const covered = executeRepayIstisnaFull(stateWith(10, 99.5, 10.5));
ok('silver-covered refusal still refuses (gate untouched)', !covered.success);
ok('silver-covered refusal names no negative amount',
  !(covered.errorAr ?? '').includes('-'), covered.errorAr);
ok('silver-covered refusal names whole-gold blocker',
  (covered.errorAr ?? '').includes('ذهب كامل'), covered.errorAr);

// Real shortfall stays exact: 10 gold + 20 silver vs 12.5 owed = 2.3 short.
const short = executeRepayIstisnaFull(stateWith(10, 20, 12.5));
ok('real shortfall refusal', !short.success);
ok('real shortfall exact', (short.errorAr ?? '').includes('ينقصك 2 ذهب و30 فضة'),
  short.errorAr);

// Bank overlay shortfall line must not render a negative amount either.
const overlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('overlay shortfall clamped / whole-gold aware',
  overlay.includes('السداد بذهب كامل، زوّد ذهبك') &&
  overlay.includes('owed - Math.max(0, state.gold) - (state.treasurySilver ?? 0) / 100 > 0'),
  'overlay still renders raw shortfall');
ok('overlay palace-loan shortfall whole-gold aware',
  overlay.includes('القرض بذهب كامل، فضة القصر ما تكفيش') &&
  overlay.includes('effectivePrincipal - palaceTotal > 0') &&
  overlay.includes('MIN_LOAN - palaceTotal > 0'),
  'overlay palace shortfall still raw');

for (const line of (covered.errorAr ?? '').split('\n')) {
  ok('refusal line under 12 words',
    line.split(/\s+/).filter(Boolean).length < 12, line);
  ok('refusal line grammar gate passes', checkGrammar(line).pass, line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31610 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
