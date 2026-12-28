// V3.1995 — the advisor school step printed a fixed plural
// pronoun for every child count («فيه 1 طفل بلا مدرسة —
// المدرسة تعلّمهم» and «2 طفلان … تعلّمهم»), while sibling
// pronoun lines agree with their count (forThemAr V3.1968,
// theyHaveAr V3.1993). Now teachesThemAr agrees («تعلّمه» at
// one, «تعلّمهما» at two, «تعلّمهم» at plural counts, eleven
// and a hundred included). Display only; no school rule or
// frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { deriveFirstStep } from '../src/game/advisor';
import { teachesThemAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1995, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31995-advisor-school-teaches-pronoun-test.ts'"));

for (const [n, expected] of [
  [1, 'تعلّمه'], [2, 'تعلّمهما'], [3, 'تعلّمهم'],
  [11, 'تعلّمهم'], [100, 'تعلّمهم'],
] as const) {
  ok(`helper ${n}`, teachesThemAr(n) === expected, teachesThemAr(n));
}

// Covered kingdom (house/well/farm/shop/mosque standing, two
// adults staffing shop and farm) with n school-age children
// and no school: the school step is the first step.
for (const [n, expected] of [
  [1, 'فيه 1 طفل بلا مدرسة — المدرسة تعلّمه.'],
  [2, 'فيه 2 طفلان بلا مدرسة — المدرسة تعلّمهما.'],
  [3, 'فيه 3 أطفال بلا مدرسة — المدرسة تعلّمهم.'],
  [11, 'فيه 11 طفلًا بلا مدرسة — المدرسة تعلّمهم.'],
] as const) {
  const s: any = structuredClone(createFreshGameState(1995));
  const keep = ['mosque', 'farm', 'shop', 'house', 'well'];
  s.cubes = s.cubes.filter(
    (c: any) => c.owner !== 'player' || keep.includes(c.themeId));
  for (const c of s.cubes) c.secondThemeId = null;
  const byTheme = (t: string) => s.cubes.find((c: any) => c.themeId === t);
  const house = byTheme('house'); const farm = byTheme('farm');
  const shop = byTheme('shop');
  const tmpl = s.citizens[0];
  const adults = [shop, farm].map((jc: any, i: number) => ({
    ...structuredClone(tmpl), id: 200 + i, name: 'بالغ' + i,
    illness: null, homeCubeId: house.id, hotelCubeId: null,
    inCamp: false, birthMonth: -30, spouseId: null,
    jobCubeId: jc.id, jobThemeId: jc.themeId, jobSlot: 0,
    employerId: null,
  }));
  const children = Array.from({ length: n }, (_, i) => ({
    ...structuredClone(tmpl), id: 300 + i, name: 'طفل' + i,
    illness: null, homeCubeId: house.id, hotelCubeId: null,
    inCamp: false, birthMonth: -10, spouseId: null,
    jobCubeId: null, jobThemeId: null, jobSlot: 0, employerId: null,
  }));
  s.citizens = [...adults, ...children];
  s.population = s.citizens.length;
  s.warehouse = { ...s.warehouse, water: 500, crops: 500, bread: 500, wood: 500, stone: 500, iron: 500, brick: 500, glass: 500 };
  s.chains = { ...(s.chains ?? {}), stores: {} };
  s.chains.stores[`${shop.id}:0`] = { bread: 50 };
  const step = deriveFirstStep(s, 2);
  ok(`school ${n} step`, step.id === 'school', step.id + ' ' + step.reasonAr);
  ok(`school ${n} pronoun agrees`, step.reasonAr === expected, step.reasonAr);
  ok(`school ${n} line under 12 words`, words(step.reasonAr) < 12, step.reasonAr);
}

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source agrees pronoun with children',
  src.includes('المدرسة ${teachesThemAr(children)}.'));
ok('no fixed plural pronoun in source',
  !src.includes('بلا مدرسة — المدرسة تعلّمهم.'));

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v31995 OK ${pass}/${pass}` : `v31995 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
