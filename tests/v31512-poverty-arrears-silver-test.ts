// V3.1512 — the monthly advisor poverty line read wage arrears
// as whole gold only: silver-only arrears (0 gold + 99 silver)
// beside a stopped workplace named the workplace and opened it,
// and with no workplace armed a new shop — while whole-gold
// arrears correctly route to the bank as the direct cause of
// empty pockets (V3.1394). The exact pool decides, like every
// other arrears face.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1512, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31512-poverty-arrears-silver-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const emptyCubes = s.cubes.map((c: any) =>
  ({ ...c, themeId: null, secondThemeId: null, degraded: false }));
const stopped = emptyCubes.map((c: any, i: number) =>
  i === 5 ? { ...c, owner: 'player', secondThemeId: 'farm', degraded: true }
  : c);

const monthly = (over: any = {}) =>
  computeAdvisorBriefing({
    month: 3, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: {},
    citizens: s.citizens, totalMonths: 24,
    peoplesBank: s.peoplesBank, cubes: emptyCubes,
    prices: createInitialPrices(), gold: 1000,
    palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
    citizenWealth: 50, population: 10, satisfaction: 85,
    warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 3,
    provinces: [], provinceEvents: [],
    ...over,
  } as never).lines;

const povertyLine = (lines: any[]) =>
  lines.find((l: any) =>
    l.textAr.includes('جيوب المواطنين') ||
    l.textAr.includes('الشعب فقير') ||
    (l.textAr.includes('متوسط ثروة المواطن') &&
      l.textAr.includes('مكان عمل واقف صيانة')));

// Silver-only arrears beside a stopped workplace: unpaid wages
// are the cause — bank, and the workplace is not named instead.
const silverStopped: any = povertyLine(
  monthly({ cubes: stopped, arrears: 0, arrearsSilver: 99 }));
ok('silver-only arrears open bank beside stopped workplace',
  silverStopped?.action?.type === 'open_bank',
  JSON.stringify(silverStopped?.action));
ok('silver-only arrears not blamed on stopped workplace',
  !!silverStopped &&
    !silverStopped.textAr.includes('مكان عمل واقف صيانة'),
  silverStopped?.textAr);

// Silver-only arrears, no workplace: bank, not a new shop.
const silverOnly: any = povertyLine(
  monthly({ arrears: 0, arrearsSilver: 99 }));
ok('silver-only arrears open bank, not shop build',
  silverOnly?.action?.type === 'open_bank',
  JSON.stringify(silverOnly?.action));

// No arrears at all: stopped workplace still named and opened.
const noArrears: any = povertyLine(monthly({ cubes: stopped }));
ok('no arrears still opens stopped workplace',
  noArrears?.action?.type === 'focus_cube' &&
    noArrears.action.cubeId === stopped[5].id,
  JSON.stringify(noArrears?.action));

// Forged silver remainder clamps under one gold, still standing.
const forged: any = povertyLine(
  monthly({ arrears: 0, arrearsSilver: 5000 }));
ok('forged silver clamped, arrears still route to bank',
  forged?.action?.type === 'open_bank',
  JSON.stringify(forged?.action));

for (const line of [silverStopped, silverOnly, noArrears]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('poverty line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line.textAr), line.textAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31512 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
