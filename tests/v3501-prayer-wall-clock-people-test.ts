// V3.501 — prayer wall-clock people stepping + illness marker.
// Instinct live V3.497: 16 selected, Asr completed 1, Maghrib 0,
// mood/memory/buff unchanged. Root cause proven by simulation:
// planSimulationSteps caps people dt at 0.1s per frame, so below
// 10fps citizens walk in slow motion while the game clock (and
// the 30 game-minute = 75 real-second prayer deadline) runs in
// real time. At 2fps capped stepping completes 0/7 in the window;
// wall-clock chunked stepping completes all. Own people now step
// from their own wall clock (chunked 0.1s, cap 2s) at tick top
// and on the 250ms heartbeat, like neighbour people since V3.49.
// Gold + flash identified: illness status marker was two crossed
// bars (gold stage-1 / red stage-2) — replaced with a jewel.
import { readFileSync } from 'fs';
import { planPeopleSteps } from '../src/game/framePacing';
import { createFreshGameState } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { cellToWorldCenter } from '../src/world3d/worldMath';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); } else console.log('ok', n, d);
};
ok('version >=V3.501', Number(GAME_VERSION.replace('V3.', '')) >= 501, GAME_VERSION);

// Pure planner: wall time preserved in <=0.1 chunks, capped 2s.
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
ok('2fps frame preserves 0.5s', Math.abs(sum(planPeopleSteps(0.5)) - 0.5) < 1e-9 &&
  planPeopleSteps(0.5).every((d) => d <= 0.1 + 1e-9));
ok('60fps frame preserved', Math.abs(sum(planPeopleSteps(1 / 60)) - 1 / 60) < 1e-9);
ok('long stall capped at 2s', Math.abs(sum(planPeopleSteps(30)) - 2) < 1e-9);
ok('bad dt safe', planPeopleSteps(0).length === 0 && planPeopleSteps(NaN).length === 0);

// Simulation of actual geometry: fresh kingdom mosque + adults,
// 75 real seconds at 2fps. Negative control = old capped dt.
function run(chunked: boolean): number {
  const s: any = createFreshGameState(99);
  const mosque = s.cubes.find((c: any) => c.themeId === 'mosque' || c.secondThemeId === 'mosque');
  const adults = s.citizens.filter((c: any) => (s.totalMonths - c.birthMonth) >= 14);
  const session: any = {
    id: 777, key: 'maghrib', nameAr: 'المغرب', day: s.day,
    triggerAbsMinute: 1080, deadlineAbsMinute: 1110,
    attendees: adults.map((c: any) => ({ citizenId: c.id, mosqueCubeId: mosque.id, mosqueSlot: mosque.themeId === 'mosque' ? 0 : 1 })),
    completedCitizenIds: [], logged: false,
  };
  const mgr = new PeopleAgentsManager(null);
  const done = new Set<number>();
  mgr.setOnPrayerCompleted((_sid: number, cid: number) => done.add(cid));
  const sea = s.cubes.filter((c: any) => c.themeId === 'sea')
    .map((c: any) => cellToWorldCenter(c.row, c.col));
  const sync = () => mgr.sync(s.cubes, s.population, s.satisfaction,
    computeStaffing(s.cubes, s.population, s.citizens).staffedSlots,
    sea, undefined, s.citizens, 18 * 3600, 0,
    { ...session, completedCitizenIds: [...done] }, 1);
  sync();
  for (let f = 0; f < 150; f++) {
    const steps = chunked ? planPeopleSteps(0.5) : [0.1];
    for (const dt of steps) mgr.update(dt);
    if (f % 2 === 0) sync();
  }
  mgr.dispose();
  return done.size;
}
const capped = run(false);
const chunkedDone = run(true);
ok('negative control: capped dt completes ~none at 2fps', capped <= 1, `${capped}`);
ok('wall-clock stepping completes congregation', chunkedDone >= 6, `${chunkedDone}`);

// Wiring: own people step at tick top + heartbeat, not capped sim.
const we = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('people wall-clock stepper wired',
  we.includes('stepPeopleAt(now)') &&
  we.includes('planPeopleSteps') &&
  we.includes('this.stepPeopleAt(performance.now())'));
ok('people stepped only in wall-clock stepper',
  we.split('this.peopleAgents.update(dt);').length - 1 === 1);

// Illness marker: no crossed bars anywhere in people layer.
const pa = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('no illness cross bars', !pa.includes('markerCross') && !pa.includes('illness cross'));
ok('illness jewel marker', pa.includes('markerIllMatA') && pa.includes('markerJewelGeo'));

console.log(fails ? `${fails} FAIL` : 'v3501 ok');
process.exit(fails ? 1 : 0);
