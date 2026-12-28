// V3.1806 — advisor first-step reasons printed the homeless and
// outfit-less counts bare («فيه 2 من الناس بلا سكن», «فيه 3 بلا
// طقم»), while sibling steps name the counted noun («فيه 3 أطفال
// بلا مدرسة»). Display only.
import { readFileSync } from 'node:fs';
import { citizensCountAr } from '../src/game/countNounAr';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1806, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31806-advisor-homeless-outfit-counted-noun-test.ts'"));

ok('one citizen singular', citizensCountAr(1) === '1 مواطن', citizensCountAr(1));
ok('two citizens dual', citizensCountAr(2) === '2 مواطنان', citizensCountAr(2));
ok('three citizens plural', citizensCountAr(3) === '3 مواطنين', citizensCountAr(3));
ok('eleven citizens singular accusative',
  citizensCountAr(11) === '11 مواطنًا', citizensCountAr(11));

const reasons: string[] = [];

// Homeless: no house cubes, n citizens with no home.
for (const [n, expected] of [
  [1, 'فيه 1 مواطن بلا سكن — البيت هو أول خطوة.'],
  [2, 'فيه 2 مواطنان بلا سكن — البيت هو أول خطوة.'],
  [3, 'فيه 3 مواطنين بلا سكن — البيت هو أول خطوة.'],
  [11, 'فيه 11 مواطنًا بلا سكن — البيت هو أول خطوة.'],
] as const) {
  const s: any = structuredClone(createFreshGameState(1806));
  s.cubes = s.cubes.filter((c: any) => c.themeId !== 'house');
  for (const c of s.cubes) if (c.secondThemeId === 'house') c.secondThemeId = null;
  const tmpl = s.citizens[0];
  s.citizens = Array.from({ length: n }, (_, i) => ({
    ...structuredClone(tmpl), id: 100 + i, name: 'مواطن' + i,
    homeCubeId: null, hotelCubeId: null, illness: null, spouseId: null,
  }));
  s.population = n;
  s.warehouse = { ...s.warehouse, wood: 500, stone: 500, iron: 500, brick: 500, glass: 500 };
  const step = deriveFirstStep(s, 2);
  reasons.push(step.reasonAr);
  ok(`homeless ${n} step`, step.id === 'housing', step.id + ' ' + step.reasonAr);
  ok(`homeless ${n} named`, step.reasonAr === expected, step.reasonAr);
}

// Outfit-less adults in an otherwise covered kingdom.
for (const [n, expected] of [
  [3, 'فيه 3 مواطنين بلا طقم: مفيش ملابس للبيع، نزرع كتانًا.'],
  [11, 'فيه 11 مواطنًا بلا طقم: مفيش ملابس للبيع، نزرع كتانًا.'],
] as const) {
  const s: any = structuredClone(createFreshGameState(1806));
  const keep = ['mosque', 'farm', 'shop', 'house', 'well'];
  s.cubes = s.cubes.filter(
    (c: any) => c.owner !== 'player' || keep.includes(c.themeId));
  for (const c of s.cubes) c.secondThemeId = null;
  const byTheme = (t: string) => s.cubes.find((c: any) => c.themeId === t);
  const house = byTheme('house'); const farm = byTheme('farm');
  const shop = byTheme('shop');
  const workCubes = [shop, farm];
  for (let i = 0; workCubes.length * 2 < n + 2; i++) {
    const c = structuredClone(farm); c.id = 900 + i;
    s.cubes.push(c); workCubes.push(c);
  }
  const tmpl = s.citizens[0];
  s.citizens = Array.from({ length: n }, (_, i) => {
    const jc = i === 0 ? shop : workCubes[1 + Math.floor((i - 1) / 2)];
    return {
      ...structuredClone(tmpl), id: 100 + i, name: 'مواطن' + i,
      wardrobe: { outfits: [], current: -1 }, illness: null,
      homeCubeId: house.id, hotelCubeId: null, inCamp: false,
      birthMonth: -30, spouseId: null,
      jobCubeId: jc.id, jobThemeId: jc.themeId, jobSlot: 0, employerId: null,
    };
  });
  s.population = n;
  // V3.2586: ready clothes — zero stock ranks chain first.
  s.warehouse = { ...s.warehouse, water: 500, crops: 500, bread: 500, clothes: 500, wood: 500, stone: 500, iron: 500, brick: 500, glass: 500 };
  s.chains = { ...(s.chains ?? {}), stores: {} };
  s.chains.stores[`${shop.id}:0`] = { bread: 50 };
  const step = deriveFirstStep(s, 2);
  reasons.push(step.reasonAr);
  ok(`outfit ${n} step`, step.id === 'clothing', step.id + ' ' + step.reasonAr);
  ok(`outfit ${n} named`, step.reasonAr === expected, step.reasonAr);
}

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('no bare homeless count', !src.includes('فيه ${homeless} من الناس'));
ok('no bare outfit count', !src.includes('فيه ${needingOutfit} بلا طقم'));

for (const reason of reasons) {
  for (const part of reason.split('\n')) {
    ok('line under 12 words', words(part) < 12, part);
  }
}

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
