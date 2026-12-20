// V3.1403 — the population dashboard's singles stat carried
// no advice: adult singles with a possible partner (or
// blocked only by the work/CV gate) left the summary calm,
// though the marriage office itself names exactly that truth
// (marriageFormationView). The stat and summary now name it
// and route to the marriage/labor office; singles with no
// possible partner for reasons the player cannot cure stay
// honest in the stat and calm in the summary.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1403, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31403-singles-marriage-advice-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// Housed pensioner singles: no homeless/unemployed/sick/
// school nag ahead of the singles line; cube 1 is the house.
const person = (id: number, gender: string, cvFiled: boolean) => ({
  ...base.citizens[0], id, gender,
  birthMonth: base.totalMonths - 70,
  homeCubeId: base.cubes[1].id, hotelCubeId: null, spouseId: null,
  illness: null, inCamp: false, cvFiled,
  jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
  parentIds: null,
});
const view = (citizens: any[]) => {
  const cubes = base.cubes.map((c: any, i: number) =>
    i === 1
      ? { ...c, owner: 'player', degraded: false,
          themeId: 'house', secondThemeId: 'house' }
      : { ...c, themeId: null, secondThemeId: null });
  const dash = populationDashboard({
    ...base, cubes, citizens, population: citizens.length,
    cemetery: { graves: [] },
  });
  const singles = dash.stats.find((s: any) => s.id === 'singles');
  return { advice: singles?.adviceAr ?? '', fix: singles?.fix, dash: dash.adviceAr };
};

// Possible partner (both CVs filed): advice names the
// marriage office and routes there; summary names it too.
const possible = view([person(1000, 'm', true), person(1001, 'f', true)]);
ok('possible partner advice names marriage office',
  possible.advice.includes('مكتب الزواج'), possible.advice);
ok('possible partner fix opens marriage office',
  possible.fix?.kind === 'office' && possible.fix?.tab === 'marriage',
  JSON.stringify(possible.fix));
ok('possible partner summary names it',
  possible.dash.includes('شريك ممكن'), possible.dash);

// Blocked only by the work/CV gate: advice names the gate
// and routes to the labor office; summary names it too.
const blocked = view([person(1000, 'm', false), person(1001, 'f', false)]);
ok('responsibility blocked advice names work or CV',
  blocked.advice.includes('شغل') && blocked.advice.includes('سيرة'),
  blocked.advice);
ok('responsibility blocked fix opens labor office',
  blocked.fix?.kind === 'office' && blocked.fix?.tab === 'labor',
  JSON.stringify(blocked.fix));
ok('responsibility blocked summary names it',
  blocked.dash.includes('الزواج واقف'), blocked.dash);

// No opposite single at all: stat stays honest and routes
// to the office truth; summary stays calm (no player cure).
const alone = view([person(1000, 'm', true)]);
ok('no opposite advice honest',
  alone.advice.includes('مفيش شريك ممكن'), alone.advice);
ok('no opposite fix opens marriage office',
  alone.fix?.kind === 'office' && alone.fix?.tab === 'marriage',
  JSON.stringify(alone.fix));
ok('no opposite summary calm',
  !alone.dash.includes('أعزب'), alone.dash);

// Married couple: no singles nag.
const married = view([
  { ...person(1000, 'm', true), spouseId: 1001 },
  { ...person(1001, 'f', true), spouseId: 1000 },
]);
ok('married advice silent', married.advice === '', married.advice);
ok('married summary calm', !married.dash.includes('أعزب'), married.dash);

for (const v of [possible, blocked, alone, married]) {
  for (const line of [v.advice, v.dash]) {
    if (!line) continue;
    ok('line under 12 words',
      line.split(/\s+/).filter(Boolean).length < 12, line);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31403 ok ${pass}/${pass}`);
if (fail) process.exit(1);
