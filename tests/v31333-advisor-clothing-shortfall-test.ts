// V3.1333 — advisor names the partial clothing shortfall: each
// outfit consumes one clothes unit (spending.ts store.clothes
// -= 1), yet a staffed clothing shop holding a single outfit
// counted as covered while more adults stood with no outfit —
// the rest buy nothing and the advisor moved on to the theater
// in silence. Name the shortfall and open the shop; stock that
// covers everyone stays silent, same law as V3.1325/V3.1332.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorClothingShopState, deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1333, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31333-advisor-clothing-shortfall-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const elders = [900, 901, 902, 903, 904, 905].map((id) => ({
  ...base.citizens[0], id, spouseId: null, birthMonth: -65,
  jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
}));
const withClothes = (clothes: number): any => ({
  ...base,
  // V3.2586: ready clothes to fill with — zero stock + no
  // chain ranks the chain first, not the shortfall line.
  warehouse: { ...base.warehouse, clothes: 0 },
  citizens: [...base.citizens, ...elders],
  population: base.population + 6,
  chains: {
    ...base.chains,
    stores: {
      ...base.chains.stores,
      '119:1': { crops: 10 }, '129:0': { crops: 10 },
      '143:0': { clothes }, '143:1': { clothes: 10 },
    },
  },
  cubes: base.cubes.map((c: any) =>
    c.id === 118 ? { ...c, secondThemeId: 'school' }
    : c.id === 143 ? { ...c, themeId: 'clothing_shop', secondThemeId: 'clothing_factory' } : c),
});

// One outfit on the shelf, several adults with none: shortfall.
const short = withClothes(1);
const shortState: any = advisorClothingShopState(
  short.cubes, short.citizens, short.population, short.chains.stores);
ok('working clothing stock total is one outfit',
  shortState.working && shortState.stockTotal === 1,
  JSON.stringify(shortState));
const step: any = deriveFirstStep(short, 2);
ok('partial stock: advisor opens the shop and names the shortfall',
  step.id === 'clothing' && step.action.type === 'focus_cube' &&
  step.action.cubeId === 143 && /ما تكفيش/.test(step.reasonAr),
  JSON.stringify(step));
ok('shortfall lines under 12 words',
  [step.titleAr, step.reasonAr, step.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12));

// Empty shelf keeps its own honest line (V3.1325).
const emptyStep: any = deriveFirstStep(withClothes(0), 2);
ok('empty shelf still named empty',
  emptyStep.id === 'clothing' && /فاضي/.test(emptyStep.reasonAr),
  JSON.stringify(emptyStep));

// Stock covering everyone: no clothing nag.
const plenty = withClothes(50);
ok('plenty of outfits: advisor moves on',
  deriveFirstStep(plenty, 2).id !== 'clothing',
  JSON.stringify(deriveFirstStep(plenty, 2)));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31333 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
