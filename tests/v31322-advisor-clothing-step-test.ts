// V3.1322 — advisor names the clothing shop: the shop step
// promised clothes from the food shop (which sells none —
// buildingInfo: «لا طعام هنا، لا ملابس هناك»), and with basics
// covered adults with no outfit got silence (goals) although
// only a staffed clothing_shop sells them one (spending.ts).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorClothingShopState, deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1322, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31322-advisor-clothing-step-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const elders = [900, 901].map((id) => ({
  ...base.citizens[0], id, spouseId: null, birthMonth: -65,
  jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
}));
// Basics covered: staffed shop + staffed school + mosque.
// Adults carry no outfit (wardrobe absent) and no clothing shop.
const fresh: any = {
  ...base,
  // V3.2595: warehouse clothes are stranded for a crown
  // shop (only a private shop pulls them), so with no
  // chain the advisor ranks the chain first, not a shop
  // that would stay empty.
  warehouse: { ...base.warehouse, clothes: 10 },
  // V3.1327: the food shop must hold real shelf stock, or the
  // advisor rightly names its empty shelf before clothing.
  chains: { ...base.chains, stores: { ...base.chains.stores, '119:1': { crops: 10 }, '129:0': { crops: 10 } } },
  citizens: [...base.citizens, ...elders],
  population: base.population + 2,
  cubes: base.cubes.map((c: any) =>
    c.id === 118 ? { ...c, secondThemeId: 'school' } : c),
};
const step: any = deriveFirstStep(fresh, 2);
ok('adults without outfit: chain first, no empty shop',
  step.id === 'clothing' && step.action.type === 'arm_theme' &&
  step.action.themeId === 'forest' /* V3.2748 source first */, JSON.stringify(step));
ok('clothing lines under 12 words',
  [step.titleAr, step.reasonAr, step.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12));
ok('level 1 locked: no clothing nag',
  deriveFirstStep(fresh, 1).id !== 'clothing');

// A clothing shop with no seller sells nothing: opened and
// named honestly, not replaced and not called maintenance.
const sellerless: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) =>
    c.id === 143 ? { ...c, themeId: 'clothing_shop' } : c),
};
const idleState = advisorClothingShopState(
  sellerless.cubes, base.citizens, base.population);
ok('sellerless clothing shop is built, not working, opened',
  idleState.built && !idleState.working && !idleState.degraded &&
  idleState.idleCubeId === 143, JSON.stringify(idleState));

// A stopped clothing shop with no chain and only stranded
// warehouse clothes: chain first (V3.2595).
const stopped: any = {
  ...sellerless,
  chains: { ...sellerless.chains, stores: { ...sellerless.chains.stores } },
  cubes: sellerless.cubes.map((c: any) =>
    c.id === 143 ? { ...c, degraded: true } : c),
};
const stoppedStep: any = deriveFirstStep(stopped, 2);
ok('stopped clothing shop: chain first, no empty fill',
  stoppedStep.id === 'clothing' &&
  stoppedStep.action.type === 'arm_theme' &&
  stoppedStep.action.themeId === 'forest' /* V3.2748 source first */,
  JSON.stringify(stoppedStep));

// The food shop no longer promises clothes it does not sell.
const advisorSrc = readFileSync('src/game/advisor.ts', 'utf8');
ok('shop step does not promise clothes',
  !advisorSrc.includes('ما تشتريش أكل ولا لبس'));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31322 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
