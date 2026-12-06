// Q7 explored: same seed at both frame rates, many seeds, and the state
// timeline of the agent whose morning distance differs most.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { CLOCK_CONSTANTS } from '../src/game/clock';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import type { Cube } from '../src/game/types';
import type { AnchorPoint } from '../src/world3d/anchors';

function lcg(seed: number): () => number { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const liveTickDt = (raw: number) => Math.min(Math.max(raw, 0.001), 0.05);

function runMorning(fps: number, seed: number, perAgent?: Map<number, number>, timeline?: Map<number, string[]>) {
  const realRandom = Math.random;
  Math.random = lcg(seed);
  try {
    let s = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
    s = gameReducer(s, { type: 'TICK' } as any);
    const seaCoords: AnchorPoint[] = s.cubes.filter((c: Cube) => c.themeId === 'sea' || c.secondThemeId === 'sea').map((c: Cube) => cellToWorldCenter(c.row, c.col));
    const mgr = new PeopleAgentsManager(null);
    const startSeconds = 8 * 3600;
    const staffed = computeStaffing(s.cubes, s.population, s.citizens).staffedSlots;
    mgr.sync(s.cubes, s.population, s.satisfaction, staffed, seaCoords, s.camp, s.citizens, startSeconds, 0, null, 1);
    const frameDt = 1 / fps;
    const frames = Math.round(24 * fps);
    let prev = new Map<number, { x: number; z: number }>();
    for (const p of mgr.getRenderedPositions()) prev.set(p.id, { x: p.x, z: p.z });
    let distance = 0;
    for (let f = 0; f < frames; f++) {
      const elapsedReal = (f + 1) * frameDt;
      const clockSeconds = (startSeconds + elapsedReal * CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK) % CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY;
      mgr.setClockSeconds(clockSeconds);
      if (f % fps === 0) {
        mgr.sync(s.cubes, s.population, s.satisfaction, staffed, seaCoords, s.camp, s.citizens, clockSeconds, 0, null, 1);
        if (timeline) for (const snap of mgr.getAgentSnapshots()) {
          const arr = timeline.get(snap.id) ?? [];
          arr.push(`${Math.round(elapsedReal)}s:${snap.state}${snap.visible ? '' : '(in)'}`);
          timeline.set(snap.id, arr);
        }
      }
      mgr.update(liveTickDt(frameDt));
      for (const p of mgr.getRenderedPositions()) { const q = prev.get(p.id); if (q) { const d = Math.hypot(p.x - q.x, p.z - q.z); distance += d; if (perAgent) perAgent.set(p.id, (perAgent.get(p.id) ?? 0) + d); } prev.set(p.id, { x: p.x, z: p.z }); }
    }
    mgr.dispose();
    return distance;
  } finally { Math.random = realRandom; }
}
const seeds = [1000, 1001, 1002, 1003, 1004, 1005, 1006, 1007, 2000, 2001, 2002, 2003];
const ratios: number[] = [];
for (const seed of seeds) {
  const d60 = runMorning(60, seed), d30 = runMorning(30, seed);
  ratios.push(d30 / d60);
  console.log(`seed ${seed}: 60fps ${d60.toFixed(1)}u 30fps ${d30.toFixed(1)}u ratio ${(d30 / d60).toFixed(3)}`);
}
const mean = ratios.reduce((a, b) => a + b, 0) / ratios.length;
console.log(`ratios: mean ${mean.toFixed(3)} min ${Math.min(...ratios).toFixed(3)} max ${Math.max(...ratios).toFixed(3)} spread ${(Math.max(...ratios) - Math.min(...ratios)).toFixed(3)}`);
const a = new Map<number, number>(), b = new Map<number, number>(), ta = new Map<number, string[]>(), tb = new Map<number, string[]>();
runMorning(60, 1000, a, ta); runMorning(30, 1000, b, tb);
for (const id of [...a.keys()].sort((x, y) => x - y)) {
  const gap = (a.get(id) ?? 0) - (b.get(id) ?? 0);
  console.log(`agent ${id}: 60fps ${(a.get(id) ?? 0).toFixed(1)} 30fps ${(b.get(id) ?? 0).toFixed(1)} gap ${gap.toFixed(1)}`);
  if (Math.abs(gap) > 8) {
    console.log(`   60fps states: ${(ta.get(id) ?? []).join(' ')}`);
    console.log(`   30fps states: ${(tb.get(id) ?? []).join(' ')}`);
  }
}
