// V3.1760 — advisor clothing shortfall printed a fixed counted
// noun for every count («ناقص 3 طقم»); 2 dual, 3-10 plural,
// 11-99 accusative singular. Now via outfitSetsCountAr.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1760, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31760-advisor-clothing-outfit-count-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// Same construction as v31333: elders with no outfit, a staffed
// clothing shop on cube 143, school second theme on cube 118.
const withElders = (elderCount: number, clothes: number): any => {
  const elders = Array.from({ length: elderCount }, (_, k) => ({
    ...base.citizens[0], id: 900 + k, spouseId: null, birthMonth: -65,
    jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
  }));
  return {
    ...base,
    // V3.2586: ready clothes — zero stock ranks chain first.
    warehouse: { ...base.warehouse, clothes: 10 },
    citizens: [...base.citizens, ...elders],
    population: base.population + elderCount,
    chains: {
      ...base.chains,
      stores: {
        ...base.chains.stores,
        '119:1': { crops: 10 }, '129:0': { crops: 10 },
        '143:0': { clothes },
      },
    },
    cubes: base.cubes.map((c: any) =>
      c.id === 118 ? { ...c, secondThemeId: 'school' }
      : c.id === 143 ? { ...c, themeId: 'clothing_shop' } : c),
  };
};
const reasonOf = (elderCount: number, clothes: number): string => {
  const step: any = deriveFirstStep(withElders(elderCount, clothes), 2);
  return step.id === 'clothing' ? step.reasonAr : `OTHER:${step.id}:${step.reasonAr}`;
};

// Probe the needing count once: with 6 elders and 1 outfit the
// shortfall printed is needing-1; derive the rest from it.
const probe = reasonOf(6, 1);
const probeShort = Number(/ناقص (\d+)/.exec(probe)?.[1] ?? NaN);
ok('probe shortfall is a positive count', probeShort > 0, probe);
const needing6 = probeShort + 1;

// Shortfall 1 (singular), 2 (dual), 3 (plural), 11 (accusative).
const cases: Array<[number, string]> = [
  [needing6 - 1, 'ناقص 1 طقم.'],
  [needing6 - 2, 'ناقص 2 طقمان.'],
  [needing6 - 3, 'ناقص 3 أطقم.'],
  [needing6 - 11, 'ناقص 11 طقمًا.'],
];
for (const [clothes, want] of cases) {
  const reason = clothes > 0 ? reasonOf(6, clothes) : '';
  ok(`shortfall wording ${want}`, reason.includes(want), reason);
  ok(`shortfall line under 12 words ${want}`, words(reason) < 12, reason);
}

// Source scan: no fixed outfit noun after the shortfall count.
const src = readFileSync('src/game/advisor.ts', 'utf8');
const bad = src.split('\n').filter((l) =>
  /ناقص \$\{needingOutfit - clothing\.stockTotal\} طقم/.test(l));
ok('advisor no fixed outfit counted noun', bad.length === 0, bad.join(' | '));

let t: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
