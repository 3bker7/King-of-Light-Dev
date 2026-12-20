// V3.1790 — the citizen-card ambition line printed a fixed
// singular for every owned-project count («بعد ما وصل لهدفه
// (2 مشروع)», «(3 مشروع)», «(11 مشروع)»), while 2 takes the
// dual, 3-10 the plural and 11-99 the accusative singular.
// Now via the existing projectsCountAr from the countedNounAr
// family (V3.1689). Display only, no number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizenWageAmbitionView } from '../src/game/payroll';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1790, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31790-ambition-owned-projects-counted-noun-test.ts'"));

type ViewState = Pick<GameState,
  'citizens' | 'cubes' | 'privateAds' | 'salarySystem' |
  'minimumWageGold' | 'wagePressure' | 'totalMonths'>;

const lineFor = (count: number): string => {
  const owner = {
    id: 1, name: 'صاحب مشروع', householdId: 1, birthMonth: -360,
    jobThemeId: null, jobCubeId: null, employerId: null, spouseId: null,
    wealth: 1000, memories: [],
    traits: { ambition: 'content' },
    attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  } as Citizen;
  const cubes = Array.from({ length: count }, (_, i) => ({
    id: i + 1, owner: 'player', privateOwnerId: 1, themeId: 'farm',
  })) as Cube[];
  const state: ViewState = {
    citizens: [owner], cubes, privateAds: [],
    salarySystem: { mode: 'daily' } as GameState['salarySystem'],
    minimumWageGold: 12,
    wagePressure: { factors: {}, ratioRing: {} },
    totalMonths: 10,
  };
  const view = citizenWageAmbitionView(owner, state);
  return view.linesAr.find((l) => l.startsWith('بعد ما وصل لهدفه')) ?? '';
};

ok('one project singular',
  lineFor(1) === 'بعد ما وصل لهدفه (1 مشروع).', lineFor(1));
ok('two projects dual',
  lineFor(2) === 'بعد ما وصل لهدفه (2 مشروعان).', lineFor(2));
ok('three projects plural',
  lineFor(3) === 'بعد ما وصل لهدفه (3 مشاريع).', lineFor(3));
ok('eleven projects accusative singular',
  lineFor(11) === 'بعد ما وصل لهدفه (11 مشروعًا).', lineFor(11));

const src = readFileSync('src/game/payroll.ts', 'utf8');
ok('no fixed singular face remains',
  !src.includes('(${ownedProjects} مشروع)'),
  'fixed مشروع face still present');
ok('face uses projectsCountAr',
  src.includes('projectsCountAr(ownedProjects)'));

for (const count of [1, 2, 3, 11]) {
  const line = lineFor(count);
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
