// V3.2008 — marriage-office without-partner line printed the
// fixed plural «مؤهلون فرديًا» for every individually-eligible
// count: one read «مؤهلون فرديًا 1 مواطن» and two read
// «مؤهلون فرديًا 2 مواطنان», while sibling counted lines agree
// with their count. The predicate now agrees via countedVerbAr:
// «مؤهل فرديًا 1 مواطن», «مؤهلان فرديًا 2 مواطنان»,
// «مؤهلون فرديًا 3 مواطنين», «مؤهل فرديًا 11 مواطنًا».
// Display only; no marriage rule or frozen-economy number moves.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2008, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32008-marriage-eligible-agreement-test.ts'"));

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
// Same-gender singles: all without a possible partner, all
// individually eligible (CV filed), so both counts move together.
const viewFor = (men: number) => marriageFormationView(
  Array.from({ length: men }, (_, i) =>
    citizen({ id: 100 + i, gender: 'm' })),
  TM
);

const cases: Array<[number, string]> = [
  [1, 'بلا شريك ممكن 1 مواطن، مؤهل فرديًا 1 مواطن.'],
  [2, 'بلا شريك ممكن 2 مواطنان، مؤهلان فرديًا 2 مواطنان.'],
  [3, 'بلا شريك ممكن 3 مواطنين، مؤهلون فرديًا 3 مواطنين.'],
  [11, 'بلا شريك ممكن 11 مواطنًا، مؤهل فرديًا 11 مواطنًا.'],
];
for (const [men, line] of cases) {
  const view = viewFor(men);
  ok(`eligible count is ${men}`,
    view.individuallyEligible === men && view.withoutPossiblePartner === men,
    `${view.individuallyEligible}/${view.withoutPossiblePartner}`);
  ok(`eligible line agrees at ${men}`,
    view.linesAr.includes(line), view.linesAr.join(' | '));
  ok(`lines under 12 words at ${men}`,
    view.linesAr.every((l) => words(l) < 12),
    view.linesAr.filter((l) => words(l) >= 12).join(' | '));
}

const src = readFileSync('src/game/marriageOffice.ts', 'utf8');
ok('no fixed plural eligible predicate left',
  !src.includes('، مؤهلون فرديًا ${'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32008 OK ${pass}/${pass}` : `v32008 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
