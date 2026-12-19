// V3.1267 — advisor-daily-test crash (farmCube undefined, line 208),
// pre-existing on V3.1264/V3.1265/V3.1266. Root: TEST FIXTURE, not
// player code — computeDailyBriefing never crashed; the fixture
// assumed the old mostly-empty fresh kingdom (2-3 empty owned
// plots, secondsOfDay-driven clock, birthMonth in months, no
// starting bakery, uncapped toasts). The current fresh kingdom is
// built up (11/12 owned plots themed, 1 empty), the clock derives
// time-of-day from totalGameSeconds, age is totalMonths-birthMonth
// in years, and toasts cap at 3. Fixture updated to the current
// shape with assertions unchanged. One real face defect fell out:
// the waiting-arrivals line «ينتظرون بيوتًا» had lost its inline
// remedy link when the text was shortened — remedies.ts now links
// «بيوتًا» to arming a house, same pattern as the clinic line.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeDailyBriefing, takeAdvisorDaySnapshot } from '../src/game/advisor';
import { briefingLineRemedies, splitTextByRemedies } from '../src/game/remedies';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1267, GAME_VERSION);

const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok(
  'advisor-daily-test is in the curated run-tests list',
  runTests.includes("'tests/advisor-daily-test.ts'")
);
ok(
  'this guard is in the curated run-tests list',
  runTests.includes("'tests/v31267-advisor-daily-fixture-current-shape-test.ts'")
);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const NOW = 1_700_000_000_000;
const s: any = createFreshGameState(NOW, 4242, lcg(777));

// The current fresh shape the fixture now reflects.
const emptyOwned = s.cubes.filter(
  (c: any) => c.owner === 'player' && c.themeId === null && !c.isRocky
);
ok('fresh kingdom has exactly one empty owned plot', emptyOwned.length === 1,
  `empty=${emptyOwned.length}`);

// Player code itself: briefing on the real fresh state never crashes.
let briefing: any = null;
try {
  briefing = computeDailyBriefing({
    day: 1,
    snapshot: takeAdvisorDaySnapshot(1, s.gold, s.population, s.cubes),
    cubes: s.cubes,
    citizens: s.citizens,
    warehouse: s.warehouse,
    prices: s.prices,
    gold: s.gold,
    population: s.population,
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
    pendingArrivals: 3,
    totalMonths: 1,
    chains: s.chains,
    peoplesBank: s.peoplesBank,
    palaceGold: s.palaceOfPeople.gold,
    lastMonthStats: s.lastMonthStats,
    salaryMode: s.salarySystem?.mode,
    minimumWageGold: s.minimumWageGold,
  } as never);
} catch (e) {
  ok('briefing on fresh state does not crash', false, String(e));
}
ok('briefing on fresh state does not crash', briefing !== null);

// The real face defect: waiting-arrivals line carries its remedy link.
const housing = briefing?.missing.find(
  (l: any) => l.action.type === 'arm_theme' && l.action.themeId === 'house'
);
ok('housing line exists for pending arrivals', housing !== undefined,
  JSON.stringify(briefing?.missing));
if (housing) {
  const segments = splitTextByRemedies(
    housing.textAr,
    briefingLineRemedies(housing, {})
  );
  ok(
    '«بيوتًا» renders as an inline link arming a house',
    segments.some(
      (seg: any) =>
        seg.remedy?.labelAr === 'بيوتًا' &&
        seg.remedy.action.type === 'arm_theme' &&
        seg.remedy.action.themeId === 'house'
    ),
    JSON.stringify(segments)
  );
  ok(
    'housing line stays under 12 words',
    housing.textAr.split(/\s+/).filter(Boolean).length < 12,
    housing.textAr
  );
}

// 60-tick simulation from the fresh state: no crash, clock advances,
// and crossing midnight through totalGameSeconds writes a briefing.
let sim: any = createFreshGameState(NOW, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks run without crash', sim.clock.totalGameSeconds > 0,
  `total=${sim.clock.totalGameSeconds}`);
const total = sim.clock.totalGameSeconds;
const cur = (8 * 3600 + total) % 86_400;
const delta = (86_399 - cur + 86_400) % 86_400;
sim = gameReducer(
  { ...sim, clock: { secondsOfDay: 86_399, totalGameSeconds: total + delta } },
  { type: 'TICK' }
);
ok('midnight rollover advances the day', sim.day === 2, `day=${sim.day}`);
ok(
  'rollover writes the daily briefing',
  (sim.advisorDailyBriefings ?? []).length === 1 &&
    sim.advisorDailyBriefings[0].day === 1,
  JSON.stringify(sim.advisorDailyBriefings?.map((b: any) => b.day))
);

console.log(`\n==== V31267 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
