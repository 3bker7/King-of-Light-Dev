// V3.1387 — the monthly advisor summary's unmet-needs line is
// medium severity («أسر بلا احتياجها الشهر الماضي») but carried
// no action, against احمد's order that advice takes us to the
// place. The line now routes to the biggest unmet need's own
// producer (HUMAN_NEEDS producerTheme, the same truth the
// founding signal reads): standing producer (either half) is
// focused, missing producer build is prepared, unknown goods
// stay honestly buttonless.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1387, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31387-advisor-unmet-needs-action-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const emptyCubes = s.cubes.map((c: any) =>
  ({ ...c, themeId: null, secondThemeId: null, degraded: false }));

const monthly = (over: any = {}) =>
  computeAdvisorBriefing({
    month: 3, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 },
    citizens: s.citizens, totalMonths: 24,
    peoplesBank: s.peoplesBank, cubes: emptyCubes,
    prices: createInitialPrices(), gold: 1000,
    palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
    citizenWealth: 0, population: s.population, satisfaction: 85,
    warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 2,
    provinces: [], provinceEvents: [],
    ...over,
  } as never).lines;

const unmetLine = (lines: any[]) =>
  // V3.1987: pronoun agrees with total («احتياجهما» at two).
  lines.find((l: any) => l.textAr.includes('بلا احتياج'));
const stats = (humanNeedUnmet: any) => ({ unmetFood: 0, humanNeedUnmet });

// Biggest unmet need (coal 4), no producer standing: prepare
// building its producer, the coal mine.
const missing: any = unmetLine(monthly({
  lastMonthStats: stats({ coal: 4, tea: 2, honey: 3, mystery_good: 1 }),
}));
ok('unmet line named', !!missing,
  JSON.stringify(monthly({
    lastMonthStats: stats({ coal: 4 }),
  }).map((l: any) => l.textAr)));
ok('unmet line medium', missing?.severity === 'medium', missing?.severity);
ok('missing producer build prepared',
  missing?.action?.type === 'arm_theme' &&
    missing.action.themeId === 'coal_mine',
  JSON.stringify(missing?.action));

// Producer standing in second half: focus it, never re-arm.
const standing = emptyCubes.map((c: any, i: number) => i === 5
  ? { ...c, owner: 'player', secondThemeId: 'coal_mine' } : c);
const standingLine: any = unmetLine(monthly({
  cubes: standing, lastMonthStats: stats({ coal: 4, tea: 2 }),
}));
ok('standing producer focused',
  standingLine?.action?.type === 'focus_cube' &&
    standingLine.action.cubeId === standing[5].id,
  JSON.stringify(standingLine?.action));

// Maintenance-stopped producer: opened, not replaced.
const stopped = emptyCubes.map((c: any, i: number) => i === 7
  ? { ...c, owner: 'player', themeId: 'tea_farm', degraded: true } : c);
const stoppedLine: any = unmetLine(monthly({
  cubes: stopped, lastMonthStats: stats({ tea: 6, honey: 1 }),
}));
ok('stopped producer focused',
  stoppedLine?.action?.type === 'focus_cube' &&
    stoppedLine.action.cubeId === stopped[7].id,
  JSON.stringify(stoppedLine?.action));

// Tie between needs: deterministic, HUMAN_NEEDS order (tea
// before honey) — never object-insertion luck.
const tie: any = unmetLine(monthly({
  lastMonthStats: stats({ honey: 3, tea: 3 }),
}));
ok('tie routes deterministically',
  tie?.action?.type === 'arm_theme' && tie.action.themeId === 'tea_farm',
  JSON.stringify(tie?.action));

// Unknown good only: no producer truth, honestly buttonless.
const unknown: any = unmetLine(monthly({
  lastMonthStats: stats({ mystery_good: 2 }),
}));
ok('unknown good named', !!unknown, JSON.stringify(unknown));
ok('unknown good buttonless', unknown?.action?.type === 'none',
  JSON.stringify(unknown?.action));

// Level 1: producer locked, gated honestly, never armed.
const locked: any = unmetLine(monthly({
  playerLevel: 1, lastMonthStats: stats({ coal: 4 }),
}));
ok('locked producer not armed', locked?.action?.type === 'none',
  JSON.stringify(locked));
ok('locked producer names opening level',
  !!locked && locked.textAr.includes('يفتح في المستوى'),
  locked?.textAr);

// No unmet needs: silent as before.
ok('no unmet needs silent',
  !unmetLine(monthly({ lastMonthStats: stats({}) })));
ok('zero unmet silent',
  !unmetLine(monthly({ lastMonthStats: stats({ coal: 0 }) })));

// Every visual line under 12 words, no English on the face.
const words = (t: string) =>
  t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
ok('lines under 12 words',
  (missing?.textAr ?? '').split('\n').every((l: string) => words(l) < 12),
  missing?.textAr);
ok('no English on face', !/[A-Za-z]/.test(missing?.textAr ?? ''),
  missing?.textAr);

// 60-tick simulation stays sound.
let sim: any = createFreshGameState(1_700_000_000_000, 777);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `${sim.gold}/${sim.population}`);

console.log(`\nv31387: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
