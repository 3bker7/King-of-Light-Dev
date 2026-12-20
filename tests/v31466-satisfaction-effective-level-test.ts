// V3.1466 — satisfaction daily-life lock read kingdom level
// only (state.level), so a kingdom-1 / XP-2 king who can
// already build the cafe was told it opens at level 2 and
// routed to the advisor. Effective level is the higher of
// kingdom/XP everywhere else (playerLevelFromState).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1466, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31466-satisfaction-effective-level-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const view = (level: number, xpLevel: number) => {
  const cubes = base.cubes.map((c: any, i: number) => i === 1
    ? { ...c, owner: 'player', degraded: false, themeId: 'house', secondThemeId: 'house' }
    : i === 2
      ? { ...c, owner: 'player', degraded: false, themeId: 'shop', secondThemeId: null }
      : { ...c, themeId: null, secondThemeId: null });
  const worker = {
    ...base.citizens[0], id: 1000, birthMonth: base.totalMonths - 30,
    homeCubeId: base.cubes[1].id, hotelCubeId: null, spouseId: null,
    illness: null, inCamp: false, cvFiled: true,
    jobCubeId: base.cubes[2].id, jobThemeId: 'shop', jobSlot: 0,
    employerId: null,
  };
  const reasons = satisfactionReasons({
    ...base, cubes, citizens: [worker], population: 1, level,
    personalGoal: { ...(base.personalGoal ?? {}), level: xpLevel },
    needs: { ...base.needs, food: 100, water: 100, housing: 100, entertainment: 15 },
    arrears: 0, hungerFlag: false,
  });
  return reasons.find((r: any) => r.id === 'entertainment');
};

const xpUnlocked: any = view(1, 2);
ok('kingdom 1 XP 2 advice does not call cafe locked',
  !!xpUnlocked && !xpUnlocked.adviceAr.includes('يفتح في المستوى'),
  xpUnlocked?.adviceAr);
ok('kingdom 1 XP 2 fix builds cafe',
  !!xpUnlocked && xpUnlocked.fix.kind === 'build' && xpUnlocked.fix.themeId === 'cafe',
  JSON.stringify(xpUnlocked?.fix));

const locked: any = view(1, 1);
ok('kingdom 1 XP 1 advice still names locked level',
  !!locked && locked.adviceAr.includes('يفتح في المستوى 2'), locked?.adviceAr);
ok('kingdom 1 XP 1 fix does not arm locked cafe',
  !!locked && !(locked.fix.kind === 'build' && locked.fix.themeId === 'cafe'),
  JSON.stringify(locked?.fix));

const kingdomUnlocked: any = view(2, 1);
ok('kingdom 2 XP 1 fix builds cafe',
  !!kingdomUnlocked && kingdomUnlocked.fix.kind === 'build'
    && kingdomUnlocked.fix.themeId === 'cafe',
  JSON.stringify(kingdomUnlocked?.fix));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31466 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
