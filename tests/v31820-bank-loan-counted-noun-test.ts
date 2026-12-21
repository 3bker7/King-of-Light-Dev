// V3.1820 — Bank loan card printed bare counts: missed
// installments with a fixed plural («أقساط فاتت (1)»), pledged
// lands bare («الأرض المرهونة (2)») and palace distance bare
// («بعد 3 عن القصر»), while sibling faces name the counted
// noun (pledgedLandsCountAr, stepsCountAr). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  missedInstallmentsCountAr,
  pledgedLandsCountAr,
  stepsObjectCountAr,
} from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1820, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31820-bank-loan-counted-noun-test.ts'"));

for (const [n, want] of [
  [0, '0 قسط فات'], [1, '1 قسط فات'], [2, '2 قسطان فاتا'],
  [3, '3 أقساط فاتت'], [11, '11 قسطًا فات'],
] as const) {
  ok(`missed installments ${n}`, missedInstallmentsCountAr(n) === want,
    missedInstallmentsCountAr(n));
  ok(`missed line under 12 words ${n}`,
    words(`${missedInstallmentsCountAr(n)}:`) < 12);
}
for (const [n, want] of [
  [1, '1 أرض مرهونة'], [2, '2 أرضان مرهونتان'],
  [3, '3 أراضٍ مرهونة'], [11, '11 أرضًا مرهونة'],
] as const) {
  ok(`pledged lands ${n}`, pledgedLandsCountAr(n) === want,
    pledgedLandsCountAr(n));
}
for (const [n, want] of [
  [1, '1 خطوة'], [2, '2 خطوتين'], [3, '3 خطوات'], [11, '11 خطوة'],
] as const) {
  ok(`distance steps ${n}`, stepsObjectCountAr(n) === want, stepsObjectCountAr(n));
  ok(`distance line under 12 words ${n}`,
    words(`أرض (بعد ${stepsObjectCountAr(n)} عن القصر)`) < 12);
}

const src = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('bank imports counted helpers',
  src.includes('missedInstallmentsCountAr') &&
  src.includes('pledgedLandsCountAr') &&
  src.includes('stepsObjectCountAr'));
ok('missed face names installments',
  src.includes('{missedInstallmentsCountAr(activeLoan.missedCount)}:'));
ok('pledged face names lands',
  src.includes('{pledgedLandsCountAr(activeLoan.collateralCubeIds.length)}:'));
ok('distance face names steps',
  src.includes('(بعد {stepsObjectCountAr(dist)} عن القصر)'));
ok('no bare loan counts',
  !src.includes('أقساط فاتت ({activeLoan.missedCount})') &&
  !src.includes('الأرض المرهونة ({activeLoan.collateralCubeIds.length})') &&
  !src.includes('(بعد {dist} عن القصر)'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
