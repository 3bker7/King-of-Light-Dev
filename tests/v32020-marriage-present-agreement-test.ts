// V3.2020 — the marriage office's only-relatives line printed a
// fixed plural «اللي موجودين» after every count («1 مواطن اللي
// موجودين من الجنس التاني قريبه القريب», «2 مواطنان اللي
// موجودين … قريباهما القريبان»), while its tail pronoun agrees
// through theirCloseRelativesAr (V3.1980). Now presentAr carries
// it («اللي موجود» / «اللي موجودان» / «اللي موجودين», eleven
// keeps the plural mirroring the tail). Display only; no
// marriage rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { presentAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { marriageFormationView } from '../src/game/marriageOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2020, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32020-marriage-present-agreement-test.ts'"));

ok('present 1/2/3/11 forms',
  presentAr(1) === 'موجود'
  && presentAr(2) === 'موجودان'
  && presentAr(3) === 'موجودين'
  && presentAr(11) === 'موجودين');

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const TM = 100;
const template = fresh.citizens[0];
function person(id: number, gender: 'm' | 'f', parents: [number, number]): Citizen {
  return {
    ...template,
    id,
    gender,
    spouseId: null,
    parentIds: parents,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    homeCubeId: null,
    householdId: 9000 + id,
    wealth: 0,
    memories: [],
    housingRequestMonth: TM,
    marriedMonth: null,
    birthMonth: TM - 30,
    cvFiled: true,
    cvFiledMonth: TM,
  };
}
function relativesLine(citizens: Citizen[]): string {
  const view = marriageFormationView(citizens, TM);
  return view.linesAr.find((l) => l.includes('من الجنس التاني')
    && l.includes('قريب')) ?? '';
}

// One blocked single: brother A, sister B, unrelated man C.
// B+C are possible partners; only A sees nothing but a relative.
const one = relativesLine([
  person(500, 'm', [900, 901]),
  person(600, 'f', [900, 901]),
  person(501, 'm', [910, 911]),
]);
ok('one single takes singular present',
  one === '1 مواطن اللي موجود من الجنس التاني قريبه القريب', one);

const two = relativesLine([
  person(500, 'm', [900, 901]),
  person(600, 'f', [900, 901]),
]);
ok('two siblings take dual present',
  two === '2 مواطنان اللي موجودان من الجنس التاني قريباهما القريبان', two);

const three = relativesLine([
  person(500, 'm', [900, 901]),
  person(501, 'm', [900, 901]),
  person(600, 'f', [900, 901]),
]);
ok('three siblings keep plural present',
  three === '3 مواطنين اللي موجودين من الجنس التاني قرايبهم القريبين', three);

const eleven = relativesLine([
  ...Array.from({ length: 6 }, (_, i) => person(500 + i, 'm', [900, 901])),
  ...Array.from({ length: 5 }, (_, i) => person(600 + i, 'f', [900, 901])),
]);
ok('eleven siblings keep plural present',
  eleven === '11 مواطنًا اللي موجودين من الجنس التاني قرايبهم القريبين', eleven);

ok('lines under 12 words',
  [one, two, three, eleven].every((l) =>
    l.split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/game/marriageOffice.ts', 'utf8');
ok('source uses agreeing present helper',
  src.includes('اللي ${presentAr(onlyRelatives)} من الجنس التاني'));
ok('no fixed plural present left',
  !src.includes('اللي موجودين من الجنس التاني'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32020 OK ${pass}/${pass}` : `v32020 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
