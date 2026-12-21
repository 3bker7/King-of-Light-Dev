// V3.1980 — the marriage office's only-relatives line printed a
// fixed plural pronoun/adjective after every count («2 مواطنان
// اللي موجودين من الجنس التاني قرايبهم القريبين»), while the
// counted noun itself varies and the no-opposite line beside it
// agrees through forThemAr (V3.1973). Now theirCloseRelativesAr
// carries it («قريبه القريب» / «قريباهما القريبان» /
// «قرايبهم القريبين», eleven keeps the plural). Display only;
// no marriage rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { theirCloseRelativesAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { marriageFormationView } from '../src/game/marriageOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1980, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31980-marriage-relatives-pronoun-test.ts'"));

ok('relatives pronoun 1/2/3/11 forms',
  theirCloseRelativesAr(1) === 'قريبه القريب'
  && theirCloseRelativesAr(2) === 'قريباهما القريبان'
  && theirCloseRelativesAr(3) === 'قرايبهم القريبين'
  && theirCloseRelativesAr(11) === 'قرايبهم القريبين');

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const TM = 100;
const template = fresh.citizens[0];
function sibling(id: number, gender: 'm' | 'f'): Citizen {
  return {
    ...template,
    id,
    gender,
    spouseId: null,
    parentIds: [900, 901],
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
function relativesLine(males: number, females: number): string {
  const citizens = [
    ...Array.from({ length: males }, (_, i) => sibling(500 + i, 'm')),
    ...Array.from({ length: females }, (_, i) => sibling(600 + i, 'f')),
  ];
  const view = marriageFormationView(citizens, TM);
  return view.linesAr.find((l) => l.includes('من الجنس التاني') && l.includes('قريب')) ?? '';
}

ok('two siblings take dual pronoun',
  relativesLine(1, 1)
    === '2 مواطنان اللي موجودان من الجنس التاني قريباهما القريبان',
  relativesLine(1, 1));
ok('three siblings take plural pronoun',
  relativesLine(2, 1)
    === '3 مواطنين اللي موجودين من الجنس التاني قرايبهم القريبين',
  relativesLine(2, 1));
ok('eleven siblings keep plural pronoun',
  relativesLine(6, 5)
    === '11 مواطنًا اللي موجودين من الجنس التاني قرايبهم القريبين',
  relativesLine(6, 5));
ok('line under 12 words',
  [[1, 1], [2, 1], [6, 5]].every(([m, f]) =>
    relativesLine(m, f).split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/game/marriageOffice.ts', 'utf8');
ok('source uses agreeing pronoun helper',
  src.includes('من الجنس التاني ${theirCloseRelativesAr(onlyRelatives)}'));
ok('no fixed plural pronoun left',
  !src.includes('من الجنس التاني قرايبهم القريبين`'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31980 OK ${pass}/${pass}` : `v31980 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
