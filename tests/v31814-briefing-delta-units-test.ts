// V3.1814 — the advisor daily briefing delta lines printed bare
// numbers: population total and change («السكان: 17 (+2 عن أمس)»)
// and the old-snapshot treasury change («(+5 عن أمس)») named no
// unit, while the silver-aware treasury line names its gold.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeDailyBriefing, type DailyBriefingInput } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1814, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31814-briefing-delta-units-test.ts'"));

const NOW = 1_700_000_000_000;
const s = createFreshGameState(NOW, 4242, undefined, true, undefined, true);
function briefing(gold: number, population: number) {
  const input: DailyBriefingInput = {
    day: 1,
    // Old snapshot: no treasurySilver baseline (pre-V3.1508 save).
    snapshot: { day: 1, gold: 100, population: 15, built: {} },
    cubes: s.cubes,
    citizens: s.citizens,
    warehouse: s.warehouse,
    prices: s.prices,
    gold,
    population,
    satisfaction: s.satisfaction,
    hungerFlag: false,
    taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth,
    ledger: [],
    marketStory: [],
    births: 0,
    arrivals: 0,
    emigrated: 0,
    villagesJoined: [],
    wagePaidGold: 0,
    wageDueGold: 0,
    wageWorkers: 0,
    monthPayrollPaid: 0,
    monthPayrollWorkers: 0,
    arrears: 0,
    bankLoans: [],
    inflationIndex: 100,
    pendingArrivals: 0,
    totalMonths: 1,
    chains: s.chains,
    peoplesBank: s.peoplesBank,
    palaceGold: s.palaceOfPeople.gold,
    lastMonthStats: s.lastMonthStats,
  };
  return computeDailyBriefing(input).events.map((e) => e.textAr);
}

const up = briefing(105, 17);
ok('treasury delta names gold',
  up.some((t) => t.includes('(+5 ذهب عن أمس)')), up.join(' | '));
ok('population total names citizens',
  up.some((t) => t.includes('السكان: 17 مواطنًا')), up.join(' | '));
ok('population delta names citizens dual',
  up.some((t) => t.includes('(+2 مواطنان عن أمس)')), up.join(' | '));

const down = briefing(98, 14);
ok('treasury drop names gold',
  down.some((t) => t.includes('(-2 ذهب عن أمس)')), down.join(' | '));
ok('population drop names citizens',
  down.some((t) => t.includes('السكان: 14 مواطنًا (-1 مواطن عن أمس)')),
  down.join(' | '));

const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('no bare population line',
  !advisor.includes('السكان: ${Math.floor(input.population)} (${signed(popDelta)} عن أمس)'));
ok('no bare treasury delta',
  !advisor.includes('(${signed(goldDelta)} عن أمس)'));

for (const line of [...up, ...down].filter((t) => t.includes('عن أمس'))) {
  ok('line under 12 words', words(line) < 12, line);
}

let state = createFreshGameState(NOW, NOW, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
