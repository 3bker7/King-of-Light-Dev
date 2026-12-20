// V3.1459 — satisfaction daily-life reason at level 1 routed
// the press to build a cafe and named mosque/cafe/theater as
// the cure, but all unlock at level 2 (constants THEMES).
// AUD-11 law (V3.1457/V3.1458): name the opening level and
// route to goals/advisor instead; at level 2 build returns.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1459, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31459-satisfaction-locked-entertainment-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// Staffed shop standing (grants its bonus), no mosque/venue.
const view = (level: number) => {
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
    needs: { ...base.needs, food: 100, water: 100, housing: 100, entertainment: 15 },
    arrears: 0, hungerFlag: false,
  });
  return reasons.find((r: any) => r.id === 'entertainment');
};

const locked: any = view(1);
ok('level 1 advice names locked opening level',
  !!locked && locked.adviceAr.includes('يفتح في المستوى 2'), locked?.adviceAr);
ok('level 1 fix does not arm locked cafe',
  !!locked && !(locked.fix.kind === 'build' && locked.fix.themeId === 'cafe'),
  JSON.stringify(locked?.fix));
ok('locked advice under 12 words',
  !!locked && locked.adviceAr.split(/\s+/).length < 12, locked?.adviceAr);

const unlocked: any = view(2);
ok('level 2 fix builds cafe again',
  !!unlocked && unlocked.fix.kind === 'build' && unlocked.fix.themeId === 'cafe',
  JSON.stringify(unlocked?.fix));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31459 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
