// V3.1457 — sick citizens with no clinic at level 1: the clinic
// unlocks at level 2, so deriveFirstStep fell through to the
// goals step claiming «الأساسيات مغطاة» while patients waited
// untreated (V3.1251: no clinic, no healing). AUD-11 law: a
// locked building is named with its opening level instead of
// silence. Locked mosque/school/clothing/theater keep their
// no-nag goals fallthrough (basics really are covered there).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1457, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31457-advisor-locked-clinic-step-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const sickCitizens = base.citizens.map((c: any, i: number) =>
  i === 0
    ? { ...c, illness: { diseaseId: 'common_cold', stage: 1, monthsSick: 0 } }
    : c);
const noClinic: any = {
  ...base,
  citizens: sickCitizens,
  cubes: base.cubes.map((c: any) => ({
    ...c,
    themeId: c.themeId === 'clinic' ? null : c.themeId,
    secondThemeId: c.secondThemeId === 'clinic' ? null : c.secondThemeId,
  })),
};

const locked: any = deriveFirstStep(noClinic, 1);
ok('sick + locked clinic: step names the clinic, not goals',
  locked.id === 'clinic', JSON.stringify(locked));
ok('locked clinic step does not claim basics covered',
  !String(locked.reasonAr).includes('الأساسيات مغطاة'),
  locked.reasonAr);
ok('locked clinic step names opening level 2',
  String(locked.reasonAr).includes('المستوى 2'), locked.reasonAr);
ok('locked clinic step routes to goals, never arms locked build',
  locked.action.type === 'open_objectives', JSON.stringify(locked.action));
ok('locked clinic lines under 12 words',
  [locked.titleAr, locked.reasonAr, locked.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12),
  JSON.stringify(locked));

const unlocked: any = deriveFirstStep(noClinic, 2);
ok('level 2: clinic step still arms the clinic build',
  unlocked.id === 'clinic' && unlocked.action.type === 'arm_theme' &&
  unlocked.action.themeId === 'clinic', JSON.stringify(unlocked));

const healthy: any = deriveFirstStep(
  { ...noClinic, citizens: base.citizens }, 1);
ok('nobody sick: no clinic step at level 1',
  healthy.id !== 'clinic', JSON.stringify(healthy));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31457 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
