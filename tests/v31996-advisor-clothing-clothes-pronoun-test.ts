// V3.1996 — the advisor clothing step printed a fixed plural
// pronoun for every outfit-less count («فيه 1 مواطن بلا طقم —
// محل الملابس يكسوهم» and «2 مواطنان … يكسوهم»), while sibling
// pronoun lines agree with their count (teachesThemAr V3.1995,
// theyHaveAr V3.1993). Now clothesThemAr agrees («يكسوه» at
// one, «يكسوهما» at two, «يكسوهم» at plural counts, eleven
// and a hundred included). Display only; no clothing rule or
// frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { deriveFirstStep } from '../src/game/advisor';
import { clothesThemAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1996, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31996-advisor-clothing-clothes-pronoun-test.ts'"));

for (const [n, expected] of [
  [1, 'يكسوه'], [2, 'يكسوهما'], [3, 'يكسوهم'],
  [11, 'يكسوهم'], [100, 'يكسوهم'],
] as const) {
  ok(`helper ${n}`, clothesThemAr(n) === expected, clothesThemAr(n));
}

// Fresh kingdom with every citizen clothed (same construction
// as v31760: shop shelves stocked, school second theme on cube
// 118) plus n outfit-less elders and one clothed elder; no
// clothing shop stands, so the clothing step is first.
const base: any = createFreshGameState(1_700_000_000_000, 4242);
const clothed = {
  outfits: [{ palette: 0, style: 0, band: 0, wear: 0, boughtMonth: 0 }],
  current: 0,
};
for (const [n, expected] of [
  [1, 'فيه 1 مواطن بلا طقم: مفيش ملابس للبيع، نزرع كتانًا.'],
  [2, 'فيه 2 مواطنان بلا طقم: مفيش ملابس للبيع، نزرع كتانًا.'],
  [3, 'فيه 3 مواطنين بلا طقم: مفيش ملابس للبيع، نزرع كتانًا.'],
  [11, 'فيه 11 مواطنًا بلا طقم: مفيش ملابس للبيع، نزرع كتانًا.'],
] as const) {
  const elders = Array.from({ length: n }, (_, k) => ({
    ...structuredClone(base.citizens[0]), id: 900 + k, spouseId: null,
    birthMonth: -65, jobCubeId: null, jobSlot: null, jobThemeId: null,
    cvFiled: true, wardrobe: { outfits: [], current: -1 },
    illness: null, inCamp: false,
  }));
  const s: any = {
    ...base,
    // V3.2595: warehouse clothes are stranded for a crown
    // shop, so the chain-first line names the count.
    warehouse: { ...base.warehouse, clothes: 20, wood: 500, stone: 500, iron: 500, brick: 500, glass: 500 },
    citizens: [
      ...base.citizens.map((c: any) => ({
        ...c, wardrobe: structuredClone(clothed),
      })),
      ...elders,
      {
        ...structuredClone(base.citizens[0]), id: 999, spouseId: null,
        birthMonth: -65, jobCubeId: null, jobSlot: null,
        jobThemeId: null, cvFiled: true,
        wardrobe: structuredClone(clothed), illness: null, inCamp: false,
      },
    ],
    population: base.population + n + 1,
    chains: {
      ...base.chains,
      stores: {
        ...base.chains.stores,
        '119:1': { crops: 10 }, '129:0': { crops: 10 },      },
    },
    cubes: base.cubes.map((c: any) =>
      c.id === 118 ? { ...c, secondThemeId: 'school' } : c),
  };
  const step = deriveFirstStep(s, 2);
  ok(`clothing ${n} step`, step.id === 'clothing', step.id + ' ' + step.reasonAr);
  ok(`clothing ${n} pronoun agrees`, step.reasonAr === expected, step.reasonAr);
  ok(`clothing ${n} line under 12 words`, words(step.reasonAr) < 12, step.reasonAr);
}

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source agrees pronoun with needingOutfit',
  src.includes('محل الملابس ${clothesThemAr(needingOutfit)}.'));
ok('no fixed plural pronoun in source',
  !src.includes('بلا طقم — محل الملابس يكسوهم.'));

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v31996 OK ${pass}/${pass}` : `v31996 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
