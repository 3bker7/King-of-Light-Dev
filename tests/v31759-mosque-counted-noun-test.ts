// V3.1759 — mosque face printed a fixed counted noun for every
// count («مساجد المملكة: 1 مسجدًا», «قائم 3 مسجدًا»,
// «قيمتها الفعلية دلوقتي +5 نقطة»); 1 singular, 2 dual,
// 3-10 plural. Now via mosquesCountAr/pointsObjectCountAr.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { mosquePrayerSatisfactionExistenceView } from '../src/game/mosqueView';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1759, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31759-mosque-counted-noun-test.ts'"));

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const mosque = fresh.cubes.find((c) => c.themeId === 'mosque')!;
const emptyPlayer = fresh.cubes.filter(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
);
const textOf = (s: GameState) =>
  mosquePrayerSatisfactionExistenceView(s, mosque.id, 0).linesAr.join('\n');

// One founding mosque: singular, zero degraded singular.
const one = textOf(fresh);
ok('one mosque singular', one.includes('مساجد المملكة: 1 مسجد.'), one);
ok('standing/degraded singular',
  one.includes('قائم 1 مسجد · واقف صيانة 0 مسجد.'), one);
ok('full marginal points many-form',
  one.includes('قيمتها الفعلية دلوقتي +30 نقطة.'), one);

// Two standing mosques: dual.
const two: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) =>
    c.id === emptyPlayer[0].id ? { ...c, themeId: 'mosque' as const } : c
  ),
};
const twoText = textOf(two);
ok('two mosques dual', twoText.includes('مساجد المملكة: 2 مسجدان.'), twoText);
ok('two standing dual',
  twoText.includes('قائم 2 مسجدان · واقف صيانة 0 مسجد.'), twoText);

// Three mosques, one degraded: plural + singular degraded.
const secondHost = fresh.cubes.find(
  (c) => c.owner === 'player' && c.id !== mosque.id &&
    c.id !== emptyPlayer[0].id && !c.secondThemeId
)!;
const three: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) => {
    if (c.id === emptyPlayer[0].id) return { ...c, themeId: 'mosque' as const };
    if (c.id === secondHost.id)
      return { ...c, secondThemeId: 'mosque' as const, degraded: true };
    return c;
  }),
};
const threeText = textOf(three);
ok('three mosques plural',
  threeText.includes('مساجد المملكة: 3 مساجد.'), threeText);
ok('two standing one degraded',
  threeText.includes('قائم 2 مسجدان · واقف صيانة 1 مسجد.'), threeText);

// Capped daily life: marginal worth 5 takes the plural.
const house = fresh.cubes.find((c) => c.themeId === 'house')!;
const seaNeighbor = fresh.cubes.find(
  (c) => Math.abs(c.row - house.row) + Math.abs(c.col - house.col) === 1
)!;
const cappedThemes: ThemeId[] = ['theater', 'cafe', 'restaurant'];
const cappedHosts = fresh.cubes.filter(
  (c) => c.owner === 'player' && c.id !== mosque.id &&
    c.id !== seaNeighbor.id && c.id !== house.id
);
const capped: GameState = {
  ...fresh,
  warehouse: { ...fresh.warehouse, bread: 10, wheat: 10 },
  citizens: Array.from({ length: 4 }, (_, k) =>
    fresh.citizens.map((c) => ({
      ...c, id: c.id + k * 100, jobCubeId: seaNeighbor.id,
      jobSlot: 0 as const, jobThemeId: 'sea' as const,
    }))
  ).flat(),
  cubes: fresh.cubes.map((c) => {
    if (c.id === seaNeighbor.id)
      return { ...c, owner: 'player' as const, themeId: 'sea' as const, secondThemeId: null };
    if (c.id === mosque.id || c.id === house.id) return c;
    const idx = cappedHosts.findIndex((e) => e.id === c.id);
    if (idx >= 0 && idx < cappedThemes.length)
      return { ...c, themeId: cappedThemes[idx], secondThemeId: null };
    return c.owner === 'player'
      ? { ...c, themeId: null, secondThemeId: null }
      : c;
  }),
};
const cappedText = textOf(capped);
ok('capped marginal points plural',
  cappedText.includes('قيمتها الفعلية دلوقتي +5 نقاط.'), cappedText);

for (const t of [one, twoText, threeText, cappedText]) {
  for (const line of t.split('\n')) {
    if (words(line) >= 12) ok('mosque line under 12 words', false, line);
  }
}
ok('mosque lines under 12 words', true);

// Source scan: no fixed mosque/point noun after a variable here.
const src = readFileSync('src/game/mosqueView.ts', 'utf8');
const bad = src.split('\n').filter((l) =>
  /\$\{(mosqueCubes|standingMosques|degradedMosques)\} مسجدًا/.test(l) ||
  /\$\{(ENTERTAINMENT_MOSQUE_BONUS|existenceMarginal)\} نقطة/.test(l));
ok('mosqueView no fixed counted noun', bad.length === 0, bad.join(' | '));

let t = fresh;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
