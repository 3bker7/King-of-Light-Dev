// V3.2921 — adaptive performance anchors follow current source law.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2921',
  Number(GAME_VERSION.replace('V3.', '')) >= 2921, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32921-adaptive-performance-current-law-test.ts'"));
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('shadow cadence: autoUpdate off + tier modulo',
  engine.includes('this.renderer.shadowMap.autoUpdate = false') &&
  /qualityFrameCount %\s*\n?\s*this\.qualityShadowUpdateEveryFrames === 0/.test(engine));
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('phone menu compact at 176px/64vw with capped height',
  topBar.includes('max-2xl:w-[min(176px,64vw)]') &&
  topBar.includes('max-2xl:max-h-[calc(100dvh-186px)]') &&
  topBar.includes('max-sm:portrait:max-h-[min(calc(62dvh+49px),calc(100dvh-var(--scene-top,158px)-114px))]'));
const legacy = readFileSync('tests/adaptive-performance-test.ts', 'utf8');
ok('legacy test healed to current anchors',
  legacy.includes('176px,64vw') && !legacy.includes('200px,72vw'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
