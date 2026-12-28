// V3.2819 — a duplicated citizen record listed the same hotel
// tenant twice, inflating the count. Dedupe by citizenId.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { hotelTenantsView } from '../src/game/hotelView';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2819',
  Number(GAME_VERSION.replace('V3.', '')) >= 2819, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32819-hotel-tenant-duplicates-test.ts'"));
const T = Date.UTC(2026, 11, 28, 12);
const base: any = createFreshGameState(T, 4242);
const plot = base.cubes[0];
const cubes = base.cubes.map((c: any, i: number) => i === 0
  ? { ...c, owner: 'player', degraded: false,
      themeId: 'hotel', secondThemeId: null }
  : { ...c, themeId: null, secondThemeId: null });
const citizens0 = base.citizens.map((c: any, i: number) => ({
  ...c, birthMonth: base.totalMonths - 360, homeCubeId: null,
  hotelCubeId: i === 0 ? plot.id : null, spouseId: null,
  cvFiled: true, jobCubeId: null, jobThemeId: null,
  jobSlot: null, employerId: null,
}));
const tenant = citizens0[0];
const citizens = [tenant, { ...tenant }, ...citizens0.slice(1)];
const view = hotelTenantsView(
  { citizens, hotelGuests: [], cubes } as never, plot.id);
ok('tenant listed once', view.tenants.filter(
  (t) => t.citizenId === tenant.id).length === 1,
  JSON.stringify(view));
ok('count matches list', view.count === view.tenants.length);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
