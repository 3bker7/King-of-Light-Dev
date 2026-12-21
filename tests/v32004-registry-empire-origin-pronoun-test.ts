// V3.2004 — the civil-registry origin line printed fixed plural
// pronouns for every empire-origin count: one such citizen read
// «1 مواطن من الإمبراطورية (أصلهم الأول مش مسجل عندنا، فمش
// بننسب لهم دولة…» and two read the same plural, while sibling
// pronoun lines agree with their count (staleNotCountedAr
// V3.2003, forThemAr V3.1968). The pronouns now agree: «أصله…
// بننسب له» at one, «أصلهما… لهما» at two, plural kept at
// zero/three/eleven. Display only; no origin rule or
// frozen-economy number moves.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2004, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32004-registry-empire-origin-pronoun-test.ts'"));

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

// n citizens with no recorded origin (empire_unknown), plus one
// born-here citizen so the empire count is exactly n.
const viewFor = (n: number) => {
  const people: Citizen[] = [];
  for (let i = 0; i < n; i++) {
    people.push(citizen({
      id: 1000 + i,
      gender: i % 2 ? 'f' : 'm',
      origin: undefined,
      arrivedDay: null,
    }));
  }
  people.push(citizen({
    id: 3000,
    origin: {
      kind: 'documented',
      countryNameAr: 'دولة أم',
      kingNameAr: 'ملكها',
      wx: 1,
      wy: 2,
      enteredDay: 1,
      entryMethod: 'visa',
    },
    arrivedDay: 1,
  }));
  return civilRegistryView({
    ...fresh,
    citizens: people,
    population: people.length,
  });
};

const cases: Array<[number, string, string]> = [
  [0, '(أصلهم الأول مش', 'بننسب لهم دولة من عندنا).'],
  [1, '(أصله الأول مش', 'بننسب له دولة من عندنا).'],
  [2, '(أصلهما الأول مش', 'بننسب لهما دولة من عندنا).'],
  [3, '(أصلهم الأول مش', 'بننسب لهم دولة من عندنا).'],
  [11, '(أصلهم الأول مش', 'بننسب لهم دولة من عندنا).'],
  [100, '(أصلهم الأول مش', 'بننسب لهم دولة من عندنا).'],
];
for (const [n, originWord, ascribeWord] of cases) {
  const view = viewFor(n);
  ok(`origin pronoun agrees at ${n}`,
    view.linesAr.join('\n').includes(originWord), view.linesAr.join(' | '));
  ok(`ascribe pronoun agrees at ${n}`,
    view.linesAr.join('\n').includes(ascribeWord), view.linesAr.join(' | '));
  ok(`lines under 12 words at ${n}`,
    view.linesAr.every((l) => words(l) < 12),
    view.linesAr.filter((l) => words(l) >= 12).join(' | '));
}

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('no fixed plural in registry origin line',
  !src.includes('من الإمبراطورية (أصلهم الأول'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32004 OK ${pass}/${pass}` : `v32004 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
