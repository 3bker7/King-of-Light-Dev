// V3.1929 — the citizen-card ambition saving line printed the
// owned-project count bare («هدفه 2 مشروعين وعنده 1»,
// «بيكرر مشروع ورا مشروع وعنده 3 دلوقتي») and the target dual
// oblique after «هدفه», while the reached-goal sibling line in
// the same view names it via projectsCountAr («بعد ما وصل
// لهدفه (3 مشاريع)»). Now both counts go through the existing
// projectsCountAr from the countedNounAr family (V3.1689).
// Display only; no ambition target, reserve or economy number
// changed.
import { readFileSync } from 'node:fs';
import { citizenWageAmbitionView } from '../src/game/payroll';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1929, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31929-ambition-owned-projects-count-test.ts'"));

type ViewState = Pick<GameState,
  'citizens' | 'cubes' | 'privateAds' | 'salarySystem' |
  'minimumWageGold' | 'wagePressure' | 'totalMonths'>;
const viewFor = (ambition: string, owned: number) => {
  const citizen = {
    id: 1, name: 'مدخر', householdId: 1, birthMonth: -360,
    jobThemeId: null, jobCubeId: null, employerId: null,
    spouseId: null, wealth: 1000, memories: [],
    traits: { ambition },
    attrs: { physical: 50, professional: 50, social: 50,
      health: 50, intelligence: 50 },
  } as Citizen;
  const cubes = Array.from({ length: owned }, (_, i) => ({
    id: i + 1, owner: 'player', privateOwnerId: 1,
  })) as GameState['cubes'];
  const state: ViewState = {
    citizens: [citizen], cubes, privateAds: [],
    salarySystem: { mode: 'daily' } as GameState['salarySystem'],
    minimumWageGold: 12,
    wagePressure: { factors: {}, ratioRing: {} },
    totalMonths: 10,
  };
  return citizenWageAmbitionView(citizen, state);
};
const lineOf = (ambition: string, owned: number) =>
  viewFor(ambition, owned).linesAr
    .find((l) => l.includes('هدفه') || l.includes('بيكرر')) ?? '';

// Driven target is 2 projects; owning 1 still saves.
ok('driven target nominative dual, owned named',
  lineOf('driven', 1) === 'هدفه 2 مشروعان وعنده 1 مشروع.',
  lineOf('driven', 1));
// Balanced target is 1 project; owning 0 still saves.
ok('balanced target singular, owned zero named',
  lineOf('balanced', 0) === 'هدفه 1 مشروع وعنده 0 مشروع.',
  lineOf('balanced', 0));
// Ambitious repeats forever; owned count named at 2/3/11.
ok('ambitious owned dual named',
  lineOf('ambitious', 2) ===
    'بيكرر مشروع ورا مشروع وعنده 2 مشروعان دلوقتي.',
  lineOf('ambitious', 2));
ok('ambitious owned few named',
  lineOf('ambitious', 3) ===
    'بيكرر مشروع ورا مشروع وعنده 3 مشاريع دلوقتي.',
  lineOf('ambitious', 3));
ok('ambitious owned many named',
  lineOf('ambitious', 11) ===
    'بيكرر مشروع ورا مشروع وعنده 11 مشروعًا دلوقتي.',
  lineOf('ambitious', 11));

for (const [ambition, owned] of
  [['driven', 1], ['balanced', 0], ['ambitious', 11]] as const) {
  for (const line of viewFor(ambition, owned).linesAr)
    ok('line under 12 words', words(line) < 12,
      `${words(line)} ${line}`);
}

const payroll = readFileSync('src/game/payroll.ts', 'utf8');
ok('no bare owned/target templates left',
  !payroll.includes("وعنده ${ownedProjects}`")
  && !payroll.includes("وعنده ${ownedProjects} دلوقتي")
  && !payroll.includes("'مشروعين'}"));

let t = createFreshGameState();
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31929 OK ${pass}/${pass}` : `v31929 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
