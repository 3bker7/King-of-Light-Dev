// V3.2007 — marriage-office single-adult total printed the
// fixed plural predicate «عزاب بالغون» for every count: one
// single read «عزاب بالغون 1 مواطن» and two read «عزاب بالغون
// 2 مواطنان», while sibling counted lines agree with their
// count. The total now counts single adults directly via
// singleAdultsCountAr: «1 أعزب بالغ», «2 أعزبان بالغان»,
// «5 عزاب بالغين», «11 أعزبًا بالغًا». Display only; no
// marriage rule or frozen-economy number moves.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2007, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32007-marriage-single-adults-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
const TM = 100;
const template = fresh.citizens[0];
const citizen = (over: Partial<Citizen>): Citizen => ({
  ...template, spouseId: null, parentIds: null, jobCubeId: null,
  jobSlot: null, jobThemeId: null, employerId: null, homeCubeId: null,
  householdId: 9000 + (over.id ?? 0), wealth: 0, memories: [],
  housingRequestMonth: TM, marriedMonth: null, birthMonth: TM - 30,
  cvFiled: true, cvFiledMonth: TM, ...over,
});
const viewFor = (men: number, women: number) => marriageFormationView(
  [
    ...Array.from({ length: men }, (_, i) =>
      citizen({ id: 100 + i, gender: 'm' })),
    ...Array.from({ length: women }, (_, i) =>
      citizen({ id: 200 + i, gender: 'f' })),
  ],
  TM
);

const cases: Array<[number, number, string]> = [
  [0, 0, '0 أعزب بالغ (0 رجل و0 امرأة)'],
  [1, 0, '1 أعزب بالغ (1 رجل و0 امرأة)'],
  [1, 1, '2 أعزبان بالغان (1 رجل و1 امرأة)'],
  [3, 2, '5 عزاب بالغين (3 رجال و2 امرأتان)'],
  [6, 5, '11 أعزبًا بالغًا (6 رجال و5 نساء)'],
];
for (const [men, women, line] of cases) {
  const view = viewFor(men, women);
  ok(`single total is ${men + women}`,
    view.singleAdults === men + women, `${view.singleAdults}`);
  ok(`single-adult line agrees at ${men + women}`,
    view.linesAr.includes(line), view.linesAr.join(' | '));
  ok(`lines under 12 words at ${men + women}`,
    view.linesAr.every((l) => words(l) < 12),
    view.linesAr.filter((l) => words(l) >= 12).join(' | '));
}

const src = readFileSync('src/game/marriageOffice.ts', 'utf8');
ok('no fixed plural single-adult predicate left',
  !src.includes('`عزاب بالغون ${'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32007 OK ${pass}/${pass}` : `v32007 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
