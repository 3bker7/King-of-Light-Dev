// V3.1249 — owner: FPS line took full width and number felt fake.
// Mini side bars, tap opens details; number = frames actually
// presented in the last second (stall time counts, not erased).
import { readFileSync } from 'node:fs';
import { FramePacingRecorder } from '../src/game/framePacing';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
// Stall 800ms then 12 fast frames in last 200ms: presented in the
// last second is ~13, never 60.
const r = new FramePacingRecorder();
r.record(16, 4, 4, 0, 0);
for (let i = 0; i < 12; i++) r.record(16, 4, 4, 0, 820 + i * 16);
const fps = r.stats(1012).presentedFps;
ok('stall not erased from fps', fps >= 10 && fps <= 16, `fps=${fps}`);
// Steady 60fps stays ~60.
const r2 = new FramePacingRecorder();
for (let i = 0; i < 70; i++) r2.record(16.7, 4, 4, 0, i * 16.7);
const fps2 = r2.stats(69 * 16.7).presentedFps;
ok('steady 60 reads ~60', fps2 >= 55 && fps2 <= 65, `fps=${fps2}`);
// Steady slow 10fps reads ~10.
const r3 = new FramePacingRecorder();
for (let i = 0; i < 15; i++) r3.record(100, 40, 40, 0, i * 100);
const fps3 = r3.stats(1400).presentedFps;
ok('steady 10 reads ~10', fps3 >= 8 && fps3 <= 12, `fps=${fps3}`);
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const overlay = perf.slice(perf.indexOf('export function PerfOverlayChip'));
ok('mini side bars not full line', overlay.includes('fps-mini-bars') && !overlay.includes('bottom-[70px]'));
ok('tap opens details', overlay.includes('aria-expanded') && overlay.includes('setOpen'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1249, GAME_VERSION);
let sim: any = createFreshGameState(7); const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31249 ok ${pass}/${pass}`);
if (fail) process.exit(1);
