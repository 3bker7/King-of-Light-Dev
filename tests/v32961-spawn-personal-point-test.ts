// V3.2961 — Instinct live defect: 3 citizens at the exact same
// point twice. Spawn placed every household member on the identical
// home doorstep anchor (sep 0), so bodies overlapped exactly until
// separation slowly fanned them out. Spawn now uses the citizen's
// own claimed doorstep dwell point.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { cellToWorldCenter } from '../src/world3d/worldMath';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2961',
  Number(GAME_VERSION.replace('V3.', '')) >= 2961, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32961-spawn-personal-point-test.ts'"));
const s: any = createFreshGameState(99);
const sea = s.cubes
  .filter((c: any) => c.themeId === 'sea' || c.secondThemeId === 'sea')
  .map((c: any) => cellToWorldCenter(c.row, c.col));
const mgr = new PeopleAgentsManager(null);
mgr.sync(s.cubes, s.population, s.satisfaction,
  computeStaffing(s.cubes, s.population, s.citizens).staffedSlots,
  sea, undefined, s.citizens, 5.5 * 3600, 0, null, 1);
const pos = mgr.getRenderedPositions();
let exactPairs = 0;
for (let i = 0; i < pos.length; i++)
  for (let j = i + 1; j < pos.length; j++)
    if (Math.hypot(pos[i].x - pos[j].x, pos[i].z - pos[j].z) < 0.05)
      exactPairs++;
ok('no exact spawn stacking', exactPairs === 0,
  `pairs=${exactPairs} bodies=${pos.length}`);
mgr.dispose();
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
