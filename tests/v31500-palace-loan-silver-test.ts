// V3.1500 — palace loan faces hid palace silver: bank view printed
// whole palace/bank gold only, loan block/refusal named the shortfall
// in whole gold (99 gold + 99 silver vs 100 loan read "short 1 gold"
// when the true shortfall is 1 silver). Name gold and silver.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { executeTakeLoan, isEligibleCollateralCube } from '../src/game/bank';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const under12 = (s: string) => s.split('\n').every((p) => words(p) < 12);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1500, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31500-palace-loan-silver-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
s.palaceOfPeople = { ...s.palaceOfPeople, gold: 99, silver: 99 };
s.peoplesBank = { ...s.peoplesBank, gold: 88, silver: 77 };

// Bank view gold lines name gold and silver.
const view = bankRequestSourceRepaymentView(s);
const palaceLine = view.linesAr.find((l) => l.startsWith('ذهب قصر الشعب'));
ok('bank view palace gold names silver',
  !!palaceLine && palaceLine.includes('99 ذهب و99 فضة'), palaceLine);
const bankLine = view.linesAr.find((l) => l.startsWith('ذهب بنك الشعب'));
ok('bank view bank gold names silver',
  !!bankLine && bankLine.includes('88 ذهب و77 فضة'), bankLine);
ok('bank view gold lines under 12 words',
  !!palaceLine && !!bankLine && under12(palaceLine) && under12(bankLine));

// Loan refusal: palace 99 gold + 99 silver, principal 100 (MIN_LOAN).
const pid = s.cubes.find((c: any) => c.themeId === 'palace')?.id ?? null;
const collIds = s.cubes
  .filter((c: any) => isEligibleCollateralCube(s.cubes, c, pid))
  .map((c: any) => c.id);
const res = executeTakeLoan(s, { principal: 100, termMonths: 3, collateralCubeIds: collIds });
ok('loan refusal names palace gold and silver',
  !res.success && !!res.errorAr && res.errorAr.includes('99 ذهب و99 فضة'),
  res.errorAr);
ok('loan refusal shortfall is 1 silver not 1 gold',
  !!res.errorAr && res.errorAr.includes('ناقص 1 فضة')
  && !res.errorAr.includes('ناقص 1 ذهب'), res.errorAr);
ok('loan refusal lines under 12 words',
  !!res.errorAr && under12(res.errorAr), res.errorAr);

// Overlay loan-block face (component source proof).
const overlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('overlay loan block names palace silver',
  overlay.includes('palaceOfPeople.silver')
  && !overlay.includes('ناقص ${effectivePrincipal - palaceGold} ذهب'));

function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
