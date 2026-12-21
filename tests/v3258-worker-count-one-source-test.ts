// V3.258: one registered-worker source for the population panel,
// civil registry, satisfaction and stars. A stale job record (gone
// building, wrong specialty/owner, employer without a seat, child,
// or a seat beyond crew capacity) is not a worker; the citizen
// still exists in the registry and a working-age stale holder is
// unemployed, never silently dropped.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import {
  kingdomStars,
  populationDashboard,
  satisfactionReasons,
} from '../src/game/hudDetails';
import { computeNeedsAndSatisfaction } from '../src/game/people';
import { computeWorkerCounts } from '../src/game/workerCounts';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, GameState } from '../src/game/types';

let n = 0;
let failed = 0;
const ok = (c: boolean, m: string) => {
  n++;
  if (!c) { failed++; console.log(`FAIL ${m}`); }
};

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

const fresh = createFreshGameState();
const totalMonths = 100;
const cube = (over: Partial<Cube>): Cube => ({
  ...fresh.cubes[0],
  owner: 'player',
  themeId: null,
  secondThemeId: null,
  privateOwnerId: null,
  degraded: false,
  ...over,
});
const cubes: Cube[] = [
  cube({ id: 10, themeId: 'farm' }), // crown crew capacity 2
  cube({ id: 11, themeId: 'shop', privateOwnerId: 90 }), // private crew 1
  cube({ id: 12, themeId: 'bakery' }),
  cube({ id: 13, themeId: 'house' }),
  cube({ id: 14, themeId: 'house' }),
  cube({ id: 15, themeId: 'house' }),
  cube({ id: 16, themeId: 'well' }),
];
const citizen = (over: Partial<Citizen>): Citizen => ({
  ...fresh.citizens[0],
  birthMonth: totalMonths - 30,
  jobCubeId: null,
  jobSlot: null,
  jobThemeId: null,
  employerId: null,
  homeCubeId: 13,
  spouseId: null,
  illness: null,
  ...over,
});
const citizens: Citizen[] = [
  citizen({ id: 1, jobCubeId: 10, jobSlot: 0, jobThemeId: 'farm' }),
  citizen({ id: 2, jobCubeId: 10, jobSlot: 0, jobThemeId: 'farm' }),
  citizen({ id: 3, jobCubeId: 10, jobSlot: 0, jobThemeId: 'farm' }), // over capacity
  citizen({ id: 4, jobCubeId: 999, jobSlot: 0, jobThemeId: 'farm' }), // gone building
  citizen({ id: 5, jobCubeId: 10, jobSlot: 0, jobThemeId: 'shop' }), // wrong specialty
  citizen({ id: 6, jobCubeId: 11, jobSlot: 0, jobThemeId: 'shop', employerId: 90 }),
  citizen({ id: 7, jobCubeId: 11, jobSlot: 0, jobThemeId: 'shop', employerId: 91 }), // wrong owner
  citizen({ id: 8, employerId: 90 }), // employer without a seat
  citizen({
    id: 9, birthMonth: totalMonths - 10,
    jobCubeId: 12, jobSlot: 0, jobThemeId: 'bakery',
  }), // child record
  citizen({ id: 10, birthMonth: totalMonths - 70 }), // pensioner
  citizen({ id: 11 }), // unemployed adult
  citizen({ id: 90, birthMonth: totalMonths - 40 }), // private owner, no seat
];
const state = {
  ...fresh,
  totalMonths,
  cubes,
  citizens,
  population: citizens.length,
  arrears: 0,
} as GameState;

const counts = computeWorkerCounts(cubes, citizens, citizens.length, totalMonths);
ok(counts.registered === 3, `registered workers = 3 real seats (got ${counts.registered})`);
ok(counts.registeredIds.size === 3 && [1, 2, 6].every((id) => counts.registeredIds.has(id)),
  'registered ids are exactly the valid seat holders');
ok(counts.staleRecords === 6, `six stale records named (got ${counts.staleRecords})`);
ok(counts.workingAge === 10, `working-age denominator = 10 (got ${counts.workingAge})`);
ok(counts.unemployed === 7, `unemployed = working-age minus registered (got ${counts.unemployed})`);
ok(Math.abs(counts.employmentRate - 0.3) < 1e-9, 'employment rate = 3/10 from the same source');

const dash = populationDashboard(state);
const byId = Object.fromEntries(dash.stats.map((s) => [s.id, s.value]));
ok(byId.total === citizens.length, 'stale holders still exist in population total');
ok(byId.workers === counts.registered, `dashboard workers match registered (${byId.workers})`);
ok(byId.unemployed === counts.unemployed, `dashboard unemployed match source (${byId.unemployed})`);
ok(byId.children === 1 && byId.pensioners === 1,
  `age categories use real age years (children ${byId.children}, pensioners ${byId.pensioners})`);

const emp = satisfactionReasons(state).find((r) => r.id === 'employment');
ok(emp?.score === 30, `satisfaction employment score = 30 (got ${emp?.score})`);
ok(emp?.reasonAr === '3 مواطنين من 10 بالغين بيشتغلوا.',
  `satisfaction employment text matches source (${emp?.reasonAr})`);

const economy = kingdomStars(state).aspects.find((a) => a.id === 'economy');
ok(economy?.detailAr.includes('التشغيل 30%'),
  `stars employment matches source (${economy?.detailAr})`);

const warehouse = Object.fromEntries(
  Object.keys(fresh.warehouse).map((k) => [k, 999])
) as typeof fresh.warehouse;
const needs = computeNeedsAndSatisfaction(
  cubes, warehouse, citizens.length, false, 0, citizens, totalMonths
);
ok(needs.satisfaction <= 30,
  `satisfaction cap uses registered employment, not stale records (got ${needs.satisfaction})`);

// Every named surface reads the one source; no screen recounts by
// raw jobCubeId/employerId presence.
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
const people = readFileSync('src/game/people.ts', 'utf8');
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
ok(hud.includes('computeEmploymentCounts'), 'hudDetails reads workerCounts');
ok(people.includes('computeEmploymentCounts'), 'people satisfaction reads workerCounts');
ok(panel.includes('registeredIds'), 'civil registry reads registeredIds');
ok(!hud.includes("typeof c.employerId === 'number'"),
  'hudDetails has no raw employer-presence count');
ok(!panel.includes("c.jobThemeId ? 'يعمل'"),
  'registry row does not call a stale theme working');

console.log(`v3258-worker-count-one-source ${n - failed}/${n}`);
if (failed > 0) process.exit(1);
