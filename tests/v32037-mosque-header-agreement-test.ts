// V3.2037 — mosque face header printed fixed plural
// «مساجد المملكة: 1 مسجد» / «2 مسجدان» / «11 مسجدًا», while
// counted headers agree via countedVerbAr (V3.2013–V3.2036).
// Display only; no mosque or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { countedVerbAr, mosquesCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { mosquePrayerSatisfactionExistenceView } from '../src/game/mosqueView';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2037, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32037-mosque-header-agreement-test.ts'"));

const header = (n: number) =>
  `${countedVerbAr(n, 'مسجد المملكة', 'مسجدا المملكة', 'مساجد المملكة')}: ${mosquesCountAr(n)}.`;
ok('header forms 0/1/2/3/11',
  header(0) === 'مساجد المملكة: 0 مسجد.'
  && header(1) === 'مسجد المملكة: 1 مسجد.'
  && header(2) === 'مسجدا المملكة: 2 مسجدان.'
  && header(3) === 'مساجد المملكة: 3 مساجد.'
  && header(11) === 'مسجد المملكة: 11 مسجدًا.',
  [0, 1, 2, 3, 11].map(header).join(' | '));

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const mosque = fresh.cubes.find((c) => c.themeId === 'mosque')!;
const emptyPlayer = fresh.cubes.filter(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
);
const textOf = (s: GameState) =>
  mosquePrayerSatisfactionExistenceView(s, mosque.id, 0).linesAr.join('\n');

const one = textOf(fresh);
ok('one mosque singular header',
  one.includes('مسجد المملكة: 1 مسجد.'), one.split('\n')[0]);

const two: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) =>
    c.id === emptyPlayer[0].id ? { ...c, themeId: 'mosque' as const } : c
  ),
};
const twoText = textOf(two);
ok('two mosques dual header',
  twoText.includes('مسجدا المملكة: 2 مسجدان.'), twoText.split('\n')[0]);

const secondHost = fresh.cubes.find(
  (c) => c.owner === 'player' && c.id !== mosque.id &&
    c.id !== emptyPlayer[0].id && !c.secondThemeId
)!;
const three: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) => {
    if (c.id === emptyPlayer[0].id) return { ...c, themeId: 'mosque' as const };
    if (c.id === secondHost.id)
      return { ...c, secondThemeId: 'mosque' as const };
    return c;
  }),
};
const threeText = textOf(three);
ok('three mosques plural header kept',
  threeText.includes('مساجد المملكة: 3 مساجد.'), threeText.split('\n')[0]);
ok('mosque lines under 12 words',
  [one, twoText, threeText].every((t) => t.split('\n').every((l) =>
    l.split(/\s+/).filter(Boolean).length < 12)));

const src = readFileSync('src/game/mosqueView.ts', 'utf8');
ok('source counts mosque header',
  src.includes(
    "countedVerbAr(mosqueCubes, 'مسجد المملكة', 'مسجدا المملكة', 'مساجد المملكة')"));
ok('no fixed plural header left',
  !src.includes('`مساجد المملكة: ${mosquesCountAr(mosqueCubes)}.'));

let sim: any = fresh;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32037 OK ${pass}/${pass}` : `v32037 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
