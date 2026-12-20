// V3.1394 — the monthly advisor summary's citizen-poverty line
// was medium severity with no button at all: it named empty
// pockets and took the player nowhere, against احمد's order that
// the advisor takes us to the place. Unpaid wages are the direct
// cause when arrears stand (bank, same remedy as the arrears
// lines); a maintenance-stopped workplace is opened, not
// replaced; otherwise the shop build that opens jobs is armed,
// the same jobs remedy the unemployment line offers (V3.1376).
// Wealthy citizens stay silent as before.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1394, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31394-advisor-poverty-action-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const emptyCubes = s.cubes.map((c: any) =>
  ({ ...c, themeId: null, secondThemeId: null, degraded: false }));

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

// No arrears, no workplace: arm the shop that opens jobs.
const missing: any = povertyLine(monthly());
ok('poverty line named', !!missing,
  JSON.stringify(monthly().map((l: any) => l.textAr)));
ok('missing workplace arms shop',
  missing?.action?.type === 'arm_theme' &&
    missing.action.themeId === 'shop',
  JSON.stringify(missing?.action));

// Stopped workplace (second half): named and opened, not replaced.
const stopped = emptyCubes.map((c: any, i: number) =>
  i === 5 ? { ...c, owner: 'player', secondThemeId: 'farm', degraded: true }
  : c);
const stoppedLine: any = povertyLine(monthly({ cubes: stopped }));
ok('stopped workplace named',
  !!stoppedLine?.textAr.includes('مكان عمل واقف صيانة'),
  stoppedLine?.textAr);
ok('stopped workplace focused',
  stoppedLine?.action?.type === 'focus_cube' &&
    stoppedLine.action.cubeId === stopped[5].id,
  JSON.stringify(stoppedLine?.action));

// Arrears standing: unpaid wages are the cause — open the bank,
// even beside a stopped workplace.
const arrearsLine: any = povertyLine(
  monthly({ cubes: stopped, arrears: 40 }));
ok('arrears opens bank',
  arrearsLine?.action?.type === 'open_bank',
  JSON.stringify(arrearsLine?.action));

// Wealthy citizens: silent as before.
ok('wealthy silent',
  !povertyLine(monthly({ citizenWealth: 500 })));
// Too few people: silent as before.
ok('small population silent',
  !povertyLine(monthly({ population: 9, citizenWealth: 45 })));

for (const line of [missing, stoppedLine, arrearsLine]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('poverty line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line.textAr), line.textAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31394 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
