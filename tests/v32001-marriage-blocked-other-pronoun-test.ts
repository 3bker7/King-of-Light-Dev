// V3.2001 — the marriage-office blocked-other reason line printed
// fixed plural pronouns for every count: one blocked single read
// «1 مواطن مانعهم سبب مسجل تاني في قيودهم» and two read
// «2 مواطنان مانعهم … قيودهم», while the sibling reason lines
// agree through forThemAr/theirCloseRelativesAr. Both pronouns
// now agree: «مانعه … قيوده» at one, «مانعهما … قيودهما» at
// two, plural kept at three/eleven. Display only; no marriage
// rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { marriageFormationView } from '../src/game/marriageOffice';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2001, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32001-marriage-blocked-other-pronoun-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
const TM = 100;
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
    householdId: 9000 + (over.id ?? 0),
    wealth: 0,
    memories: [],
    housingRequestMonth: TM,
    marriedMonth: null,
    birthMonth: TM - 30,
    cvFiled: true,
    cvFiledMonth: TM,
    ...over,
  };
}

// n singles each claimed by a stale spouse link from an underage
// record (already_married for every pair), plus one free pair so
// only the claimed singles land in blockedOther.
const viewFor = (n: number) => {
  const people: Citizen[] = [];
  for (let i = 0; i < n; i++) {
    people.push(citizen({ id: 1000 + i, gender: i % 2 ? 'f' : 'm' }));
    people.push(citizen({
      id: 2000 + i, gender: i % 2 ? 'm' : 'f',
      spouseId: 1000 + i, birthMonth: TM - 5,
    }));
  }
  people.push(citizen({ id: 3000, gender: 'm' }));
  people.push(citizen({ id: 3001, gender: 'f' }));
  return marriageFormationView(people, TM);
};

const cases: Array<[number, string]> = [
  [1, '1 مواطن مانعه سبب مسجل تاني في قيوده'],
  [2, '2 مواطنان مانعهما سبب مسجل تاني في قيودهما'],
  [3, '3 مواطنين مانعهم سبب مسجل تاني في قيودهم'],
  [11, '11 مواطنًا مانعهم سبب مسجل تاني في قيودهم'],
];
for (const [n, expected] of cases) {
  const view = viewFor(n);
  ok(`blocked count ${n}`, view.blockedOther === n,
    `blockedOther=${view.blockedOther}`);
  ok(`pronouns agree at ${n}`,
    view.linesAr.includes(expected), view.linesAr.join(' | '));
  ok(`lines under 12 words at ${n}`,
    view.linesAr.every((l) => words(l) < 12),
    view.linesAr.filter((l) => words(l) >= 12).join(' | '));
}

const src = readFileSync('src/game/marriageOffice.ts', 'utf8');
ok('no fixed plural pronouns in blocked-other line',
  !src.includes('مانعهم سبب مسجل تاني في قيودهم'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32001 OK ${pass}/${pass}` : `v32001 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
