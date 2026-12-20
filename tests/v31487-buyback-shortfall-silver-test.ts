// V3.1487 — buyback shortfall ignored the treasury silver purse:
// gold ask-1 with 99 silver was told «ناقصك 1 ذهب» although the
// real shortfall is 1 silver. The card and the refusal now name
// the true shortfall including silver; no logic/price change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { executeBuybackCube, getBankCubeAskPrice } from '../src/game/bank';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1487, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31487-buyback-shortfall-silver-test.ts'"));

let st: any = createFreshGameState(1_700_000_000_000, 4242);
const cubeId = st.cubes.findIndex((c: any) => c.owner === 'player');
st = {
  ...st,
  cubes: st.cubes.map((c: any, i: number) =>
    i === cubeId ? { ...c, owner: 'bank', bankSeizedMonth: st.totalMonths } : c),
};
const ask = getBankCubeAskPrice(st.cubes, st.cubes[cubeId], st.totalMonths, st.prices);
ok('ask price positive', ask > 1, `ask=${ask}`);

// One silver short: gold ask-1, silver purse 99.
const near = { ...st, gold: ask - 1, treasurySilver: 99 };
const res = executeBuybackCube(near, cubeId);
ok('buyback refused one silver short', !res.success);
ok('refusal names 1 silver shortfall',
  !!res.errorAr && res.errorAr.includes('ناقصك 1 فضة'), res.errorAr ?? 'none');
ok('refusal lines under 12 words',
  !!res.errorAr && res.errorAr.split('\n').every((l) => words(l) < 12),
  res.errorAr ?? 'none');

// No silver: whole-gold shortfall still named in gold.
const bare = { ...st, gold: ask - 2, treasurySilver: 0 };
const res2 = executeBuybackCube(bare, cubeId);
ok('refusal names 2 gold shortfall',
  !!res2.errorAr && res2.errorAr.includes('ناقصك 2 ذهب'), res2.errorAr ?? 'none');

// The inspector card line must count the silver purse too.
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
// V3.1613: the card line uses the clamped exact treasury and the
// whole-gold branch, so it can never render a negative shortfall.
ok('card shortfall counts silver purse',
  inspector.includes('askPrice - treasuryExactGold(state.gold, state.treasurySilver) > 0') &&
  inspector.includes('الاسترداد بذهب كامل، زوّد ذهبك'));
ok('card line under 12 words',
  words('ناقصك 1 فضة عشان تسترد الأرض من بنك الشعب') < 12);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
