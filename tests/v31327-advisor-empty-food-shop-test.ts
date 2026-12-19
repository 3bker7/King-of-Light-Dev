// V3.1327 — advisor names the empty food shop: a staffed shop
// with an empty shelf sells nobody food (spending.ts buys only
// where shelfStockOf > 0), yet the advisor counted it covered
// and moved on while the warehouse held food nobody could buy.
// Name the empty shop and open it; a stocked shelf (or stocked
// bakery bread) stays silent, same law as V3.1325 clothing.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorShopState, deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1327, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31327-advisor-empty-food-shop-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const elders = [900, 901, 902, 903, 904, 905].map((id) => ({
  ...base.citizens[0], id, spouseId: null, birthMonth: -65,
  jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
}));
// Basics covered and the shop staffed, but every shelf empty.
const fresh: any = {
  ...base,
  citizens: [...base.citizens, ...elders],
  population: base.population + 6,
  cubes: base.cubes.map((c: any) =>
    c.id === 118 ? { ...c, secondThemeId: 'school' }
    : c.id === 143 ? { ...c, themeId: 'clothing_shop' } : c),
  chains: {
    ...base.chains,
    stores: { '143:0': { clothes: 5 } },
  },
};
const state: any = advisorShopState(
  fresh.cubes, fresh.citizens, fresh.population, fresh.chains?.stores);
ok('staffed shop with empty shelf is not stocked',
  state.working && state.stocked === false && state.workingCubeId !== null,
  JSON.stringify(state));

const step: any = deriveFirstStep(fresh, 2);
ok('empty food shop: advisor opens it and names the shelf',
  step.id === 'shop' && step.action.type === 'focus_cube' &&
  step.action.cubeId === state.workingCubeId && /فاضي/.test(step.reasonAr),
  JSON.stringify(step));
ok('empty-shop lines under 12 words',
  [step.titleAr, step.reasonAr, step.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12));

// A stocked shelf is covered: no shop nag.
const stocked: any = {
  ...fresh,
  chains: {
    ...fresh.chains,
    stores: {
      ...fresh.chains.stores,
      '119:1': { crops: 10 }, '129:0': { crops: 10 },
    },
  },
};
const stockedState: any = advisorShopState(
  stocked.cubes, stocked.citizens, stocked.population,
  stocked.chains.stores);
ok('stocked shelf reads stocked', stockedState.stocked,
  JSON.stringify(stockedState));
ok('stocked shelf: advisor moves on',
  deriveFirstStep(stocked, 2).id !== 'shop',
  JSON.stringify(deriveFirstStep(stocked, 2)));

// Stocked bakery bread is real food for sale: no empty-shop nag.
const bakery: any = {
  ...fresh,
  chains: {
    ...fresh.chains,
    stores: { ...fresh.chains.stores, '142:1': { bread: 5 } },
  },
};
ok('stocked bakery bread: advisor moves on',
  deriveFirstStep(bakery, 2).id !== 'shop',
  JSON.stringify(deriveFirstStep(bakery, 2)));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31327 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
