// V3.2005 — the arrival-camp line in the population panel printed
// fixed plural pronouns for every camp-resident count: one resident
// read «سكان مخيم الوصول: 1 مواطن. تسجيلهم أصلًا قائم ولهم
// أشكالهم في المخيم» and two read the same plural, while sibling
// pronoun lines agree with their count (theirOriginAr V3.2004,
// forThemAr V3.1968). The pronouns now agree: «تسجيله… وله شكله»
// at one, «تسجيلهما… ولهما شكلاهما» at two, plural kept at
// three and at the camp cap of six. Display only; no camp rule
// or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationRegisteredVisibleTransitionView } from '../src/game/hudDetails';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2005, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32005-camp-resident-pronoun-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
const viewFor = (n: number) =>
  populationRegisteredVisibleTransitionView({
    ...fresh,
    camp: {
      cubeId: null,
      residentIds: fresh.citizens.slice(0, n).map((c) => c.id),
    },
  });

const cases: Array<[number, string]> = [
  [1, 'تسجيله أصلًا قائم وله شكله في المخيم'],
  [2, 'تسجيلهما أصلًا قائم ولهما شكلاهما في المخيم'],
  [3, 'تسجيلهم أصلًا قائم ولهم أشكالهم في المخيم'],
  [6, 'تسجيلهم أصلًا قائم ولهم أشكالهم في المخيم'],
];
for (const [n, line] of cases) {
  const view = viewFor(n);
  ok(`camp count is ${n}`, view.campResidents === n,
    `campResidents=${view.campResidents}`);
  ok(`camp pronouns agree at ${n}`,
    view.linesAr.join('\n').includes(line), view.linesAr.join(' | '));
  ok(`lines under 12 words at ${n}`,
    view.linesAr.every((l) => words(l) < 12),
    view.linesAr.filter((l) => words(l) >= 12).join(' | '));
}

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('no fixed plural in camp line',
  !src.includes('تسجيلهم أصلًا قائم ولهم أشكالهم'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32005 OK ${pass}/${pass}` : `v32005 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
