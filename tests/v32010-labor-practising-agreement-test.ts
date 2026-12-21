// V3.2010 — labor-office skill line printed fixed plural
// «ممارسون حاليًا» for every practising-worker count: one read
// «ممارسون حاليًا 1 عامل» and two «ممارسون حاليًا 2 عاملان»,
// while sibling counted lines agree with their count. The
// predicate now agrees via countedVerbAr: «ممارس» at one and
// eleven, «ممارسان» at two, plural kept at zero and three.
// Display only; no skill rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { jobsSkillUnemploymentView } from '../src/game/laborOffice';
import { createSeededRng } from '../src/game/rng';
import type { Citizen, Cube } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2010, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32010-labor-practising-agreement-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11,
  createSeededRng(11));
const TM = fresh.totalMonths;
const farmCube = fresh.cubes.find((c) => c.themeId === 'farm')!;
const template = fresh.citizens[0];

// n practising workers, each seated alone on a cloned farm cube
// with one month of farm practice.
const viewFor = (n: number) => {
  const cubes: Cube[] = Array.from({ length: Math.max(n, 1) }, (_, i) => ({
    ...farmCube, id: 1000 + i, secondThemeId: null,
  }));
  const citizens: Citizen[] = Array.from({ length: n }, (_, i) => ({
    ...template, id: i + 1, householdId: i + 1,
    birthMonth: TM - 30, spouseId: null, parentIds: null,
    jobCubeId: 1000 + i, jobSlot: 0 as const,
    jobThemeId: 'farm' as const, employerId: null,
    skills: { farm: 1 }, cvFiled: false, cvFiledMonth: null,
  }));
  return jobsSkillUnemploymentView(citizens, cubes, n, TM);
};

const cases: Array<[number, string]> = [
  [0, 'ممارسون حاليًا 0 عامل · بالحد الكامل 0 عامل'],
  [1, 'ممارس حاليًا 1 عامل · بالحد الكامل 0 عامل'],
  [2, 'ممارسان حاليًا 2 عاملان · بالحد الكامل 0 عامل'],
  [3, 'ممارسون حاليًا 3 عمال · بالحد الكامل 0 عامل'],
  [11, 'ممارس حاليًا 11 عاملًا · بالحد الكامل 0 عامل'],
];
for (const [n, line] of cases) {
  const view = viewFor(n);
  ok(`practising count is ${n}`, view.skilledWorkers === n,
    String(view.skilledWorkers));
  ok(`practising predicate agrees at ${n}`,
    view.linesAr.includes(line), view.linesAr.join(' | '));
  ok(`lines under 12 words at ${n}`,
    view.linesAr.every((l) => words(l) < 12),
    view.linesAr.filter((l) => words(l) >= 12).join(' | '));
}

const src = readFileSync('src/game/laborOffice.ts', 'utf8');
ok('no fixed plural practising predicate left',
  !src.includes('`ممارسون حاليًا ${'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32010 OK ${pass}/${pass}` : `v32010 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
