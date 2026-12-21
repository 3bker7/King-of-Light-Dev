// V3.1990 — the labor-office crown/private line printed a fixed
// plural pronoun for every appointed count («منهم 1 عامل
// بمنشآت المملكة…» and «منهم 2 عاملان …»), so singular and
// dual disagreed, while sibling pronoun lines agree through
// fromThemAr (V3.1989). Now the pronoun agrees with the
// appointed total («منه» at one, «منهما» at two; plural kept
// at zero and plural counts). Display only; no labor rule or
// frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { fromThemAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { jobsSkillUnemploymentView } from '../src/game/laborOffice';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1990, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31990-labor-from-them-pronoun-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const seated = fresh.citizens.filter((c) => c.jobCubeId !== null);
const unseated = fresh.citizens.filter((c) => c.jobCubeId === null);
const crownLine = (n: number): string => {
  const citizens = n === 0 ? unseated.slice(0, 1) : seated.slice(0, n);
  return jobsSkillUnemploymentView(
    citizens, fresh.cubes, citizens.length, fresh.totalMonths).linesAr
    .find((l) => l.includes('بمنشآت المملكة')) ?? '';
};

ok('zero keeps plural pronoun',
  crownLine(0) === 'منهم 0 عامل بمنشآت المملكة و0 عامل عند مواطنين.',
  crownLine(0));
ok('one appointed singular pronoun',
  crownLine(1) === 'منه 1 عامل بمنشآت المملكة و0 عامل عند مواطنين.',
  crownLine(1));
ok('two appointed dual pronoun',
  crownLine(2) === 'منهما 2 عاملان بمنشآت المملكة و0 عامل عند مواطنين.',
  crownLine(2));
ok('four appointed plural pronoun',
  crownLine(4) === 'منهم 4 عمال بمنشآت المملكة و0 عامل عند مواطنين.',
  crownLine(4));
ok('eleven helper plural pronoun', fromThemAr(11) === 'منهم', fromThemAr(11));
ok('lines each under 12 words',
  [0, 1, 2, 4].every(
    (n) => crownLine(n).split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/game/laborOffice.ts', 'utf8');
ok('source agrees pronoun with appointed total',
  src.includes("workingIds.size === 0 ? 'منهم' : fromThemAr(workingIds.size)"));
ok('no fixed pronoun in source',
  !src.includes('`منهم ${workersCountAr(crownWorkers)}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31990 OK ${pass}/${pass}` : `v31990 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
