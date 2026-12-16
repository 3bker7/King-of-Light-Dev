import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { alertBadgeScaleForFrustum } from '../src/world3d/alertBadgePick';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';

let pass = 0;
let fail = 0;
const ok = (cond: boolean, name: string) => {
  if (cond) pass++;
  else { fail++; console.log('FAIL', name); }
};

ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp V3.409');

// Screen-constant: scale/frustum ratio constant across zoom range,
// capped both ways so it never covers the building zoomed in.
const ratio = (f: number) => alertBadgeScaleForFrustum(f) / f;
ok(Math.abs(ratio(24) - ratio(40)) < 1e-9, 'same screen size zoomed in vs default');
ok(alertBadgeScaleForFrustum(12) < alertBadgeScaleForFrustum(24), 'closer zoom, smaller world badge');
ok(alertBadgeScaleForFrustum(200) === 2.1, 'zoomed out capped, never huge');
ok(alertBadgeScaleForFrustum(4) >= 0.55, 'extreme zoom floor, still visible');
ok(alertBadgeScaleForFrustum(0) === 2.1, 'invalid frustum safe default');

const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
ok(engine.includes('alertBadgeScaleForFrustum(this.currentFrustumHeight)'), 'badge scale follows frustum per frame');

const textures = readFileSync(new URL('../src/world3d/textures.ts', import.meta.url), 'utf8');
ok(textures.includes('tex.repeat.set(64, 64)'), 'paving bricks smaller at zoom');
ok(textures.includes("ctx.fillStyle = '#D8C4A2'"), 'mortar tone close to brick, no grid read');

const T = Date.UTC(2026, 11, 16, 12);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as any);
ok(Number.isFinite(sim.gold), 'one-minute sim clean');

console.log(`v3406 badge zoom + paving: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
