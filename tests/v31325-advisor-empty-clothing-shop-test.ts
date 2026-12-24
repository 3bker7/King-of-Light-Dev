// V3.1325 — advisor names the empty clothing shop: a staffed
// clothing shop with zero clothes in stock sells nobody an
// outfit (spending.ts filters stocked shops only), yet the
// advisor counted it covered and moved on while adults stood
// with no outfit. Name the empty shop and open it; a stocked
// shop stays silent, same law as V3.1322.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorClothingShopState, deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1325, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31325-advisor-empty-clothing-shop-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const elders = [900, 901, 902, 903, 904, 905].map((id) => ({
  ...base.citizens[0], id, spouseId: null, birthMonth: -65,
  jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
}));
// Basics covered: staffed shop + school + clothing shop + mosque.
// The clothing shop stands staffed but its stock is empty.
const fresh: any = {
  ...base,
  // V3.2586: ready clothes to fill with — zero stock + no
  // chain ranks the chain first, not «املأ».
  warehouse: { ...base.warehouse, clothes: 0 },
  citizens: [...base.citizens, ...elders],
  population: base.population + 6,
  // V3.1327: stocked food shelf, or the advisor names it first.
  chains: { ...base.chains, stores: { ...base.chains.stores, '119:1': { crops: 10 }, '129:0': { crops: 10 }, '143:1': { clothes: 10 } } },
  cubes: base.cubes.map((c: any) =>
    c.id === 118 ? { ...c, secondThemeId: 'school' }
    : c.id === 143 ? { ...c, themeId: 'clothing_shop', secondThemeId: 'clothing_factory' } : c),
};
const state = advisorClothingShopState(
  fresh.cubes, fresh.citizens, fresh.population, fresh.chains?.stores);
ok('staffed clothing shop with empty stock is not stocked',
  state.working && !state.stocked && state.workingCubeId === 143,
  JSON.stringify(state));

const step: any = deriveFirstStep(fresh, 2);
ok('empty clothing shop: advisor opens it and names the stock',
  step.id === 'clothing' && step.action.type === 'focus_cube' &&
  step.action.cubeId === 143 && /فاضي/.test(step.reasonAr),
  JSON.stringify(step));
ok('empty-shop lines under 12 words',
  [step.titleAr, step.reasonAr, step.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12));

// A stocked clothing shop is covered: no clothing nag.
const stocked: any = {
  ...fresh,
  chains: {
    ...fresh.chains,
    // V3.1333: stock must cover everyone needing an outfit.
    stores: { ...fresh.chains.stores, '143:0': { clothes: 50 } },
  },
};
const stockedState = advisorClothingShopState(
  stocked.cubes, stocked.citizens, stocked.population,
  stocked.chains.stores);
ok('stocked clothing shop reads stocked', stockedState.stocked,
  JSON.stringify(stockedState));
ok('stocked clothing shop: advisor moves on',
  deriveFirstStep(stocked, 2).id !== 'clothing',
  JSON.stringify(deriveFirstStep(stocked, 2)));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31325 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
