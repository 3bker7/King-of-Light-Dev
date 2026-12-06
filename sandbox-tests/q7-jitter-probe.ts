import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { CLOCK_CONSTANTS } from '../src/game/clock';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import type { Cube } from '../src/game/types';
import type { AnchorPoint } from '../src/world3d/anchors';
function lcg(seed: number): () => number { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const liveTickDt = (raw: number) => Math.min(Math.max(raw, 0.001), 0.05);
function probe(fps: number, watch: number) {
  const realRandom = Math.random;
  Math.random = lcg(1000);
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
    let prev: { x: number; z: number } | null = null;
    let total = 0, jumps: number[] = [];
    const trace: string[] = [];
    for (let f = 0; f < frames; f++) {
      const elapsedReal = (f + 1) * frameDt;
      const clockSeconds = (startSeconds + elapsedReal * CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK) % CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY;
      mgr.setClockSeconds(clockSeconds);
      if (f % fps === 0) mgr.sync(s.cubes, s.population, s.satisfaction, staffed, seaCoords, s.camp, s.citizens, clockSeconds, 0, null, 1);
      mgr.update(liveTickDt(frameDt));
      const p = mgr.getRenderedPositions().find((q) => q.id === watch);
      if (!p) { prev = null; continue; }
      if (prev) { const d = Math.hypot(p.x - prev.x, p.z - prev.z); total += d; jumps.push(d); }
      prev = { x: p.x, z: p.z };
      if (f < fps * 3 && f % Math.max(1, Math.round(fps / 6)) === 0) trace.push(`(${p.x.toFixed(2)},${p.z.toFixed(2)})`);
    }
    jumps.sort((a, b) => b - a);
    console.log(`${fps}fps agent ${watch}: total ${total.toFixed(1)}u over 24s, biggest single-frame jump ${(jumps[0] ?? 0).toFixed(3)}u, median ${(jumps[Math.floor(jumps.length / 2)] ?? 0).toFixed(4)}u, frames ${jumps.length}`);
    console.log(`   first 3s: ${trace.join(' ')}`);
    mgr.dispose();
  } finally { Math.random = realRandom; }
}
probe(60, 7); probe(30, 7); probe(60, 6); probe(30, 6);
