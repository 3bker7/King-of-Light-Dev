// V3.1107 — owner phone: away window centered + summary only,
// FPS reads the current second, night colours keep saturation.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { FramePacingRecorder } from '../src/game/framePacing';
import { evaluateSkyState } from '../src/world3d/skyCycle';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };

const away = readFileSync(new URL('../src/components/AwayReport.tsx', import.meta.url), 'utf8');
ok('away window centered', /fixed inset-0[^"]*items-center justify-center/.test(away));
ok('away not bottom sheet', !away.includes('bottom-0'));
ok('no technical absence block on face', !away.includes('absenceView.linesAr') && !away.includes('kingdomDaysAr'));
ok('summary view used', away.includes('awaySummaryView'));

// FPS: 4s heavy (100ms frames) then 1s smooth (16.7ms) must read
// the current second (~60), not the 5s average (~21).
const rec = new FramePacingRecorder();
let t = 0;
for (let i = 0; i < 40; i++) { t += 100; rec.record(100, 5, 5, 10, t); }
for (let i = 0; i < 60; i++) { t += 16.7; rec.record(16.7, 2, 2, 10, t); }
const fps = rec.stats(t).presentedFps;
ok('fps reads current second', fps >= 55 && fps <= 65, `fps=${fps}`);
// Steady known cadence: 33.3ms frames read ~30.
const rec2 = new FramePacingRecorder();
let t2 = 0;
for (let i = 0; i < 90; i++) { t2 += 33.3; rec2.record(33.3, 2, 2, 10, t2); }
const fps2 = rec2.stats(t2).presentedFps;
ok('fps steady 30', fps2 >= 28 && fps2 <= 32, `fps=${fps2}`);

// Graphics: night tint is per-channel cool, not grey scalar —
// sand keeps hue separation (blue channel relatively lifted),
// terrain darker than bodies, noon untouched.
const noon = evaluateSkyState(12 * 3600);
const night = evaluateSkyState(21 * 3600 + 7 * 60);
const rgb = (night as any).terrainTintRgb as { r: number; g: number; b: number } | undefined;
ok('night terrain tint per-channel', !!rgb && rgb.b > rgb.r + 0.08, JSON.stringify(rgb));
ok('night terrain still dark', !!rgb && rgb.r <= 0.36 && rgb.g <= 0.42, JSON.stringify(rgb));
const noonRgb = (noon as any).terrainTintRgb as { r: number; g: number; b: number } | undefined;
ok('noon tint untouched', !!noonRgb && noonRgb.r === 1 && noonRgb.g === 1 && noonRgb.b === 1);
const basic = (night as any).basicTintRgb as { r: number; g: number; b: number } | undefined;
ok('bodies lighter than terrain at night', !!basic && !!rgb && basic.g > rgb.g, JSON.stringify(basic));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1107, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31107 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
