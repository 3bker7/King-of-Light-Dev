// V3.2012 — labor-office employment line printed fixed plural
// «باحثون بسيرة نشطة» for every active-CV seeker count: one read
// «باحثون بسيرة نشطة: 1 باحث» and two «باحثون بسيرة نشطة:
// 2 باحثان», while sibling counted lines agree with their count.
// The predicate now agrees via countedVerbAr: «باحث» at one and
// eleven, «باحثان» at two, plural kept at zero and three.
// Display only; no seeker rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { jobsSkillUnemploymentView } from '../src/game/laborOffice';
import { createSeededRng } from '../src/game/rng';
import type { Citizen } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2012, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32012-labor-seekers-agreement-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11,
  createSeededRng(11));
const TM = fresh.totalMonths;
const template = fresh.citizens[0];

// n active-CV seekers: working age, no seat, CV filed.
const viewFor = (n: number) => {
  const citizens: Citizen[] = Array.from({ length: n }, (_, i) => ({
    ...template, id: i + 1, householdId: i + 1,
    birthMonth: TM - 30, spouseId: null, parentIds: null,
    jobCubeId: null, jobSlot: null,
    jobThemeId: null, employerId: null,
    skills: {}, cvFiled: true, cvFiledMonth: TM,
  }));
  return jobsSkillUnemploymentView(citizens, fresh.cubes, n, TM);
};

const cases: Array<[number, string]> = [
  [0, 'باحثون بسيرة نشطة: 0 باحث'],
  [1, 'باحث بسيرة نشطة: 1 باحث'],
  [2, 'باحثان بسيرة نشطة: 2 باحثان'],
  [3, 'باحثون بسيرة نشطة: 3 باحثين'],
  [11, 'باحث بسيرة نشطة: 11 باحثًا'],
];
for (const [n, frag] of cases) {
  const view = viewFor(n);
  ok(`seeker count is ${n}`, view.seekers === n,
    String(view.seekers));
  ok(`seeker predicate agrees at ${n}`,
    view.linesAr.some((l) => l.includes(frag)),
    view.linesAr.join(' | '));
  ok(`lines under 12 words at ${n}`,
    view.linesAr.every((l) => words(l) < 12),
    view.linesAr.filter((l) => words(l) >= 12).join(' | '));
}

const src = readFileSync('src/game/laborOffice.ts', 'utf8');
ok('no fixed plural seeker predicate left',
  !src.includes('باحثون بسيرة نشطة: ${'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32012 OK ${pass}/${pass}` : `v32012 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
