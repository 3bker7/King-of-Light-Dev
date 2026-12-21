// V3.1993 — the mosque buffed-citizens line printed a fixed
// plural pronoun for every count («عندهم النشاط دلوقتي
// 1 مواطن» and «عندهم النشاط دلوقتي 2 مواطنان»), while
// sibling pronoun lines agree through forThemAr/fromThemAr
// (V3.1968–V3.1992). Now the pronoun agrees («عنده» at one,
// «عندهما» at two, «عندهم» at zero and plural counts).
// Display only; no prayer rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { mosquePrayerSatisfactionExistenceView } from '../src/game/mosqueView';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1993, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31993-mosque-buffed-they-have-test.ts'"));

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const mosque = fresh.cubes.find((c) => c.themeId === 'mosque')!;

const lineWith = (buffed: number): string => {
  const state: GameState = {
    ...fresh,
    citizens: fresh.citizens.map((c, i) =>
      i < buffed ? { ...c, prayerBuffUntil: 10_000_000 } : c),
  };
  const view = mosquePrayerSatisfactionExistenceView(state, mosque.id, 0);
  return view.linesAr.find((l) => l.includes('النشاط دلوقتي')) ?? '';
};

const cases = [
  [0, 'عندهم النشاط دلوقتي 0 مواطن.'],
  [1, 'عنده النشاط دلوقتي 1 مواطن.'],
  [2, 'عندهما النشاط دلوقتي 2 مواطنان.'],
  [4, 'عندهم النشاط دلوقتي 4 مواطنين.'],
] as const;

for (const [buffed, expected] of cases) {
  const line = lineWith(buffed);
  ok(`pronoun agrees buffed ${buffed}`, line === expected, line);
  ok(`line under 12 words buffed ${buffed}`, words(line) < 12, line);
}

const src = readFileSync('src/game/mosqueView.ts', 'utf8');
ok('source agrees pronoun with buffed citizens',
  src.includes('theyHaveAr(buffedCitizens)'));
ok('no fixed plural pronoun in source',
  !src.includes('`عندهم النشاط دلوقتي'));
const countSrc = readFileSync('src/game/countNounAr.ts', 'utf8');
ok('they-have helper defined',
  countSrc.includes('export const theyHaveAr'));

let sim = createFreshGameState(T0, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31993 OK ${pass}/${pass}` : `v31993 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
