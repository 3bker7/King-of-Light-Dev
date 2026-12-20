// V3.1767 — loan term faces printed a fixed counted noun
// («على 12 أشهر» in the decree projection and success toast);
// 3-10 take the plural, 11-99 the singular. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { isEligibleCollateralCube } from '../src/game/bank';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1767, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31767-loan-term-months-counted-noun-test.ts'"));

const T = Date.UTC(2026, 11, 16, 12);
const act = (st: any, a: any) => gameReducer(st, a) as any;
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const palaceId = fresh.cubes.find((c: any) => c.themeId === 'palace')?.id ?? null;
const owned = fresh.cubes
  .filter((c: any) => isEligibleCollateralCube(fresh.cubes, c, palaceId))
  .map((c: any) => c.id);

for (const [term, want] of [[3, '3 أشهر'], [6, '6 أشهر'], [12, '12 شهر']] as const) {
  const loan = act({ ...fresh, toasts: [] },
    { type: 'TAKE_LOAN', principal: 100, termMonths: term, collateralCubeIds: owned });
  const toast = loan.toasts.find((t: any) => t.kind === 'action-success')?.message ?? '';
  const decree = loan.decrees[loan.decrees.length - 1]?.projectedAr ?? '';
  ok(`loan ${term} toast counted noun`,
    loan.bankLoans.length > fresh.bankLoans.length
      && toast.includes(`على ${want} بلا زيادة`), toast);
  ok(`loan ${term} decree counted noun`,
    decree.includes(`\n${want} بلا أي زيادة`), decree);
  ok(`loan ${term} lines under 12 words`,
    [...toast.split('\n'), ...decree.split('\n')].every((l) => words(l) < 12),
    `${toast} | ${decree}`);
}

const gs = readFileSync('src/game/gameState.ts', 'utf8');
ok('no fixed loan term counted noun in source',
  !gs.includes('${newLoan.termMonths} أشهر'));

let t: any = fresh;
for (let i = 0; i < 60; i++) t = act(t, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
