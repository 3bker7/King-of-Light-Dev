// V3.192 owner defects (احمد 2026-12-13):
// 1. No shop built yet people happy/eating/satisfied/trusting = fake.
//    Root: satisfaction read warehouse stock directly (genesis 85 with
//    no food/water source, no jobs). Fix: food score 0 without a real
//    source, water 0 without a well, variety bonus gated, and basics
//    complement each other — satisfaction capped by the weakest basic
//    (food/water/housing/employment), no floor, can fall to 1.
// 2. Kingdom/world sometimes black for seconds at start. Root:
//    renderer.setSize clears the drawing buffer; under the entry-gate
//    heartbeat the next frame can be seconds away. Fix: synchronous
//    repaint after resize, horizon clear colour + canvas background,
//    context-restored repaint.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { computeNeedsAndSatisfaction } from '../src/game/people';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); } };

const fresh = createFreshGameState(0, 11);
check('genesis: no source/no jobs => satisfaction 1 (was 85)', fresh.satisfaction === 1, `got ${fresh.satisfaction}`);
check('genesis food need 0 despite stocked warehouse', fresh.needs.food === 0);
check('genesis water need 0 despite stocked warehouse', fresh.needs.water === 0);

// With shop + well + jobs the same stock satisfies again.
const cubes = fresh.cubes.map((c) => ({ ...c }));
const owned = cubes.filter((c) => c.owner === 'player' && !c.themeId);
owned[0].themeId = 'shop'; owned[1].themeId = 'well';
const citizens = fresh.citizens.map((c) => ({ ...c, jobCubeId: owned[0].id }));
const fed = computeNeedsAndSatisfaction(cubes, fresh.warehouse, fresh.population, false, 0, citizens, 0);
check('shop+well+jobs => satisfaction recovers > 35', fed.satisfaction > 35, `got ${fed.satisfaction}`);
check('fed food need > 0', fed.needs.food > 0);

const we = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
check('clear colour is horizon, never black', we.includes('setClearColor(HORIZON_COLOR, 1)'));
check('canvas CSS background is desert haze', we.includes("canvas.style.background = '#e8d9b0'"));
check('resize repaints synchronously', we.includes('this.presentedFrames > 0 && !this.disposed'));
check('context restored repaints', we.includes("addEventListener('webglcontextrestored'"));
console.log(`v3192-no-fake-satisfaction: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
