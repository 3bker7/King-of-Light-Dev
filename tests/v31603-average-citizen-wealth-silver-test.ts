// V3.1603 — average citizen wealth read whole-gold wealth only
// and floored the division: ten citizens with 19 gold + 99.5
// silver each average 19 gold and 99.5 silver, but the advisor
// and palace inspector named only «19 ذهب». Worse, a true average
// above the 20-gold poverty line could still trigger (and keep)
// the poverty line when the purses carried it over.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import {
  computeAdvisorBriefing,
  filterStaleAdvisorLines,
} from '../src/game/advisor';
import { checkGrammar } from '../src/game/grammarGate';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1603, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31603-average-citizen-wealth-silver-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const emptyCubes = s.cubes.map((c: any) =>
  ({ ...c, themeId: null, secondThemeId: null, degraded: false }));
const citizens = (wealth: number, wageSilver: number) =>
  Array.from({ length: 10 }, (_, i) => ({
    ...s.citizens[i % s.citizens.length], id: 9000 + i, wealth, wageSilver,
  }));

const monthly = (over: any = {}) =>
  computeAdvisorBriefing({
    month: 3, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: {},
    citizens: citizens(19, 99.5), totalMonths: 24,
    peoplesBank: s.peoplesBank, cubes: emptyCubes,
    prices: createInitialPrices(), gold: 1000,
    palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
    citizenWealth: 190, population: 10, satisfaction: 85,
    warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 3,
    provinces: [], provinceEvents: [],
    ...over,
  } as never).lines;

const povertyLine = (lines: any[]) =>
  lines.find((l: any) =>
    l.textAr.includes('جيوب المواطنين') ||
    l.textAr.includes('الشعب فقير') ||
    l.textAr.includes('متوسط ثروة المواطن'));

const named: any = povertyLine(monthly());
ok('average names gold and purse silver',
  !!named && named.textAr.includes('19 ذهب و99.5 فضة'), named?.textAr);
ok('average not floored whole gold',
  !!named && !/متوسط ثروة المواطن 19 —/.test(named.textAr), named?.textAr);

const silverOnly: any = povertyLine(monthly({
  citizens: citizens(0, 99.5), citizenWealth: 0,
}));
ok('silver-only average names half silver',
  !!silverOnly && silverOnly.textAr.includes('99.5 فضة'), silverOnly?.textAr);
ok('silver-only average not zero gold',
  !!silverOnly && !silverOnly.textAr.includes('0 ذهب'), silverOnly?.textAr);

// Recorded wealth 192 over 10 citizens plus 99.5 silver in every
// purse averages 20 gold and 19.5 silver: above the poverty line,
// so no poverty line may be born from the floored 19.
const aboveCitizens = citizens(19, 99.5).map((c: any, i: number) =>
  i < 2 ? { ...c, wealth: 20 } : c);
const above: any = povertyLine(monthly({
  citizens: aboveCitizens, citizenWealth: 192,
}));
ok('purse-carried average above line stays silent', !above, above?.textAr);

// The same exact average retires a stored poverty line.
const stored = [{
  severity: 'medium' as const,
  textAr: 'متوسط ثروة المواطن 19 — الشعب فقير',
  action: { type: 'none' as const },
}];
const kept = filterStaleAdvisorLines(
  stored as never, emptyCubes, 10, aboveCitizens as never,
  { citizenWealth: 192 });
ok('stored poverty line retired by exact average', kept.length === 0,
  JSON.stringify(kept));
const stillPoor = filterStaleAdvisorLines(
  stored as never, emptyCubes, 10, citizens(19, 99.5) as never,
  { citizenWealth: 190 });
ok('stored poverty line kept while truly below line',
  stillPoor.length === 1, JSON.stringify(stillPoor));

// Forged purse silver clamps at the 99.5 fraction cap.
const forged: any = povertyLine(monthly({
  citizens: citizens(19, 5000), citizenWealth: 190,
}));
ok('forged purse clamped in average',
  !!forged && forged.textAr.includes('19 ذهب و99.5 فضة'), forged?.textAr);

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector average uses exact helper',
  inspector.includes('averageCitizenWealthGold('));
ok('inspector average not floored whole gold',
  !inspector.includes('{avgCitizenWealth} ذهب'));

for (const line of [named, silverOnly]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('poverty line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
    ok('poverty line grammar gate passes', checkGrammar(part).pass, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31603 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
