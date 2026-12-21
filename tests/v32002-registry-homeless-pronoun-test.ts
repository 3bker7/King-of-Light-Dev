// V3.2002 — the civil-registry housing line printed a fixed
// plural «ودول محتاجين بيوت» for every homeless count: one
// roofless citizen read «1 مواطن بلا سكن مسجل، ودول محتاجين
// بيوت» and two read the same plural, while sibling pronoun
// lines agree with their count (forThemAr V3.1968, theyHaveAr
// V3.1993). The phrase now agrees by count and is
// gender-neutral: «والبيت غير متوفر بعد» at one (V3.2022),
// «والسكن غير متوفر لهما» at two (V3.2017), «والبيوت غير
// متوفرة بعد» at three/eleven (V3.2022).
// Display only; no housing rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { civilRegistryView } from '../src/game/hudDetails';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2002, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32002-registry-homeless-pronoun-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
const template = fresh.citizens[0];
function citizen(over: Partial<Citizen>): Citizen {
  return {
    ...template,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    homeCubeId: null,
    hotelCubeId: null,
    householdId: 9000 + (over.id ?? 0),
    wealth: 0,
    memories: [],
    ...over,
  };
}

// n roofless citizens plus one housed citizen (standing player
// house), so «الباقي» is real and homeless === n exactly.
const house = fresh.cubes.find(
  (c) => c.owner === 'player' && c.themeId === 'house'
);
ok('fresh state has a player house', !!house);
const viewFor = (n: number) => {
  const people: Citizen[] = [];
  for (let i = 0; i < n; i++) {
    people.push(citizen({ id: 1000 + i, gender: i % 2 ? 'f' : 'm' }));
  }
  people.push(citizen({ id: 3000, homeCubeId: house?.id ?? null }));
  return civilRegistryView({
    ...fresh,
    citizens: people,
    population: people.length,
  });
};

const cases: Array<[number, string]> = [
  [1, 'والبيت غير متوفر بعد؛ الباقي مسجل لهم سكن في بطاقتهم.'],
  [2, 'والسكن غير متوفر لهما؛ الباقي مسجل لهم سكن في بطاقتهم.'],
  [3, 'والبيوت غير متوفرة بعد؛ الباقي مسجل لهم سكن في بطاقتهم.'],
  [11, 'والبيوت غير متوفرة بعد؛ الباقي مسجل لهم سكن في بطاقتهم.'],
];
for (const [n, expected] of cases) {
  const view = viewFor(n);
  ok(`homeless count ${n}`, view.homeless === n,
    `homeless=${view.homeless}`);
  ok(`pronoun agrees at ${n}`,
    view.linesAr.includes(expected), view.linesAr.join(' | '));
  ok(`lines under 12 words at ${n}`,
    view.linesAr.every((l) => words(l) < 12),
    view.linesAr.filter((l) => words(l) >= 12).join(' | '));
}

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('no fixed plural in registry housing line',
  !src.includes('ودول محتاجين بيوت؛'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32002 OK ${pass}/${pass}` : `v32002 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
