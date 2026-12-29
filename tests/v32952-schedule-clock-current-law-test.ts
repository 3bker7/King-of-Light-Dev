// V3.2952 — schedule clock must follow the real time of day:
// at 23:00 nobody is WORKING/PLAYING; sleep phase routes home.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2952',
  Number(GAME_VERSION.replace('V3.', '')) >= 2952, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32952-schedule-clock-current-law-test.ts'"));

const s = createFreshGameState(99);
const sea = s.cubes
  .filter((c) => c.themeId === 'sea' || c.secondThemeId === 'sea')
  .map((c) => cellToWorldCenter(c.row, c.col));
const mgr = new PeopleAgentsManager(null);
const start = 18.5 * 3600;
mgr.sync(s.cubes, s.population, s.satisfaction,
  computeStaffing(s.cubes, s.population, s.citizens).staffedSlots,
  sea, undefined, s.citizens, start, 0, null, 1);
mgr.setDriveStateView({
  citizens: s.citizens, cubes: s.cubes, warehouse: s.warehouse,
  population: s.population, totalMonths: s.totalMonths,
  eternalRecord: s.eternalRecord,
});
let clock = start;
const dt = 0.25;
const steps = Math.floor((4.5 * 3600) / 24 / dt); // 18:30 -> 23:00
for (let i = 0; i < steps; i++) {
  clock += dt * 24;
  mgr.setClockSeconds(clock);
  mgr.update(dt);
}
const snaps = mgr.getAgentSnapshots();
ok('by 23:00 no WORKING', snaps.every((a) => a.state !== 'WORKING'),
  snaps.map((a) => a.state).join(','));
ok('by 23:00 no PLAYING', snaps.every((a) => a.state !== 'PLAYING'),
  snaps.map((a) => a.state).join(','));
ok('by 23:00 phase is sleep for all',
  snaps.every((a) => (a as { phase?: string }).phase === 'sleep'),
  snaps.map((a) => (a as { phase?: string }).phase).join(','));
mgr.dispose();

const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
