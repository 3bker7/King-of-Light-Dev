// Is the walk itself frame-dependent? Same town, same dice, both frame rates.
// Instrumented build: the walking layer reports every step it takes (the
// logical advance, before the separation offset is added).
//
// This probe needs a two-line read-only hook in src/world3d/peopleAgents.ts,
// immediately after the walking layer advances a body:
//     a.x += (dx / dist) * step;
//     a.z += (dz / dist) * step;
//     {
//       const __h = (globalThis as unknown as { __probeStep?: (id: number, wi: number, s: number) => void }).__probeStep;
//       if (__h) __h(a.id, a.waypointIdx, step);
//     }
// Without the hook the probe measures nothing and says so.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { CLOCK_CONSTANTS } from '../src/game/clock';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import type { Cube } from '../src/game/types';
import type { AnchorPoint } from '../src/world3d/anchors';

function lcg(seed: number): () => number { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const liveTickDt = (raw: number) => Math.min(Math.max(raw, 0.001), 0.05);

type Acc = { rendered: number; logical: Map<number, number>; wp: Map<number, number>; lastWi: Map<number, number>; movers: Set<number> };

function runMorning(fps: number, seed: number): Acc {
  const acc: Acc = { rendered: 0, logical: new Map(), wp: new Map(), lastWi: new Map(), movers: new Set() };
  const realRandom = Math.random;
  Math.random = lcg(seed);
  (globalThis as any).__probeStep = (id: number, wi: number, step: number) => {
    acc.logical.set(id, (acc.logical.get(id) ?? 0) + step);
    if (step > 0) acc.movers.add(id);
    const last = acc.lastWi.get(id);
    if (last === undefined) acc.lastWi.set(id, wi);
    else if (wi > last) { acc.wp.set(id, (acc.wp.get(id) ?? 0) + (wi - last)); acc.lastWi.set(id, wi); }
  };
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
    const prev = new Map<number, { x: number; z: number }>();
    for (const p of mgr.getRenderedPositions()) prev.set(p.id, { x: p.x, z: p.z });
    for (let f = 0; f < frames; f++) {
      const elapsedReal = (f + 1) * frameDt;
      const clockSeconds = (startSeconds + elapsedReal * CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK) % CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY;
      mgr.setClockSeconds(clockSeconds);
      if (f % fps === 0) mgr.sync(s.cubes, s.population, s.satisfaction, staffed, seaCoords, s.camp, s.citizens, clockSeconds, 0, null, 1);
      mgr.update(liveTickDt(frameDt));
      for (const p of mgr.getRenderedPositions()) { const q = prev.get(p.id); if (q) acc.rendered += Math.hypot(p.x - q.x, p.z - q.z); prev.set(p.id, { x: p.x, z: p.z }); }
    }
    mgr.dispose();
    return acc;
  } finally { (globalThis as any).__probeStep = undefined; Math.random = realRandom; }
}
const sum = (m: Map<number, number>) => [...m.values()].reduce((a, b) => a + b, 0);
{ const probe = runMorning(60, 1000); if (sum(probe.logical) === 0) { console.log('HOOK MISSING: the walking layer reported no steps. Apply the probe hook documented at the top of this file to src/world3d/peopleAgents.ts in a scratch copy, then run again.'); process.exit(2); } }
const seeds = [1000, 1001, 1002, 1003, 1004, 1005, 1006, 1007];
console.log('seed | rendered60 rendered30 ratioR | logical60 logical30 ratioL | wp60 wp30 | movers60 movers30');
const rR: number[] = [], rL: number[] = [];
for (const seed of seeds) {
  const a = runMorning(60, seed), b = runMorning(30, seed);
  const L60 = sum(a.logical), L30 = sum(b.logical);
  const ratioR = b.rendered / a.rendered, ratioL = L60 > 0 ? L30 / L60 : 0;
  rR.push(ratioR); rL.push(ratioL);
  console.log(`${seed} | ${a.rendered.toFixed(1)} ${b.rendered.toFixed(1)} ${ratioR.toFixed(3)} | ${L60.toFixed(1)} ${L30.toFixed(1)} ${ratioL.toFixed(3)} | ${sum(a.wp)} ${sum(b.wp)} | ${a.movers.size} ${b.movers.size}`);
}
const mean = (xs: number[]) => xs.reduce((x, y) => x + y, 0) / xs.length;
console.log(`SAME-SEED rendered ratio30 mean ${mean(rR).toFixed(3)} min ${Math.min(...rR).toFixed(3)} max ${Math.max(...rR).toFixed(3)}`);
console.log(`SAME-SEED logical  ratio30 mean ${mean(rL).toFixed(3)} min ${Math.min(...rL).toFixed(3)} max ${Math.max(...rL).toFixed(3)}`);
// Q7's own design: different seeds per rate.
const q60 = Array.from({ length: 8 }, (_, i) => runMorning(60, 1000 + i).rendered);
const q30 = Array.from({ length: 8 }, (_, i) => runMorning(30, 2000 + i).rendered);
console.log(`Q7-STYLE rendered 60 [${q60.map(d => d.toFixed(0)).join(',')}] mean ${mean(q60).toFixed(1)} | 30 [${q30.map(d => d.toFixed(0)).join(',')}] mean ${mean(q30).toFixed(1)} | ratio ${(mean(q30) / mean(q60)).toFixed(3)}`);
const l60 = Array.from({ length: 8 }, (_, i) => sum(runMorning(60, 1000 + i).logical));
const l30 = Array.from({ length: 8 }, (_, i) => sum(runMorning(30, 2000 + i).logical));
console.log(`Q7-STYLE logical  60 mean ${mean(l60).toFixed(1)} | 30 mean ${mean(l30).toFixed(1)} | ratio ${(mean(l30) / mean(l60)).toFixed(3)}`);
