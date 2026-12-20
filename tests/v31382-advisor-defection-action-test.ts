// V3.1382 — the monthly advisor summary names a village that
// defected as a critical line with no action: "راجع رضا" but no
// button taking the player to the village's place, against
// احمد's order that advice takes us to the place. The line now
// focuses the defected village's own center cube.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1382, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31382-advisor-defection-action-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const center = 40;

const monthly = (events: any[]) =>
  computeAdvisorBriefing({
    month: 3, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 },
    citizens: s.citizens, totalMonths: 24,
    peoplesBank: s.peoplesBank, cubes: s.cubes,
    prices: createInitialPrices(), gold: 1000,
    palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
    citizenWealth: 0, population: s.population, satisfaction: 85,
    warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 2,
    provinces: [], provinceEvents: events,
  } as never).lines;

const defected = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('انفصلت'));

const line: any = defected(monthly([
  { id: 'e1', month: 3, kind: 'village_defected', centerCubeId: center, labelAr: 'قرية' },
]));
ok('defection named', !!line,
  JSON.stringify(monthly([]).map((l: any) => l.textAr)));
ok('defection is critical', line?.severity === 'critical', line?.severity);
ok('defection takes player to village place',
  line?.action?.type === 'focus_cube' && line?.action?.cubeId === center,
  JSON.stringify(line?.action));

// Another center, same law.
const other: any = defected(monthly([
  { id: 'e2', month: 3, kind: 'village_defected', centerCubeId: 77, labelAr: 'قرية' },
]));
ok('other village focuses its own center',
  other?.action?.type === 'focus_cube' && other?.action?.cubeId === 77,
  JSON.stringify(other?.action));

// No defection this month: quiet. Old month: quiet.
ok('quiet without defection', !defected(monthly([])));
ok('quiet for old month', !defected(monthly([
  { id: 'e3', month: 2, kind: 'village_defected', centerCubeId: center, labelAr: 'قرية' },
])));

if (line) {
  for (const part of line.textAr.split('\n')) {
    ok('defection line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31382 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
