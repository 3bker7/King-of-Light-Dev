// V3.2003 — the civil-registry stale-record line printed a fixed
// plural «ودول مش بيتحسبوا شغل في السجل» for every stale count:
// one stale job record read «1 قيد عمل قديم … ودول مش بيتحسبوا»
// and two read the same plural, while sibling pronoun lines agree
// with their count (theyNeedHomesAr V3.2002, forThemAr V3.1968).
// The pronoun/verb now agree: «وده مش بيتحسب» at one, «وهما مش
// بيتحسبا» at two, plural kept at three/eleven. Display only; no
// employment rule or frozen-economy number moves.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2003, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32003-registry-stale-record-pronoun-test.ts'"));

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

// n citizens whose job record points at no real workplace, so
// staleRecords === n exactly, plus one clean citizen.
const viewFor = (n: number) => {
  const people: Citizen[] = [];
  for (let i = 0; i < n; i++) {
    people.push(citizen({
      id: 1000 + i,
      gender: i % 2 ? 'f' : 'm',
      jobCubeId: 999999,
      jobSlot: 0,
      jobThemeId: 'farm',
    }));
  }
  people.push(citizen({ id: 3000 }));
  return civilRegistryView({
    ...fresh,
    citizens: people,
    population: people.length,
  });
};

const cases: Array<[number, string]> = [
  [1, 'حقيقي، وده مش بيتحسب شغل في السجل.'],
  [2, 'حقيقي، وهما مش بيتحسبا شغل في السجل.'],
  [3, 'حقيقي، ودول مش بيتحسبوا شغل في السجل.'],
  [11, 'حقيقي، ودول مش بيتحسبوا شغل في السجل.'],
];
for (const [n, expected] of cases) {
  const view = viewFor(n);
  ok(`stale count ${n}`, view.staleJobRecords === n,
    `stale=${view.staleJobRecords}`);
  ok(`pronoun agrees at ${n}`,
    view.linesAr.includes(expected), view.linesAr.join(' | '));
  ok(`lines under 12 words at ${n}`,
    view.linesAr.every((l) => words(l) < 12),
    view.linesAr.filter((l) => words(l) >= 12).join(' | '));
}

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('no fixed plural in registry stale line',
  !src.includes('حقيقي، ودول مش بيتحسبوا'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32003 OK ${pass}/${pass}` : `v32003 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
