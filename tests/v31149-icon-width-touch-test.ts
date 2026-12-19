// V3.1149 — icon buttons were 40px wide (min-h-11 height only).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const files = ['AwayReport', 'BuildDock', 'HudDetailsPanel', 'WorldMapOverlay'];
for (const f of files) {
  const src = readFileSync(new URL(`../src/components/${f}.tsx`, import.meta.url), 'utf8');
  ok(`${f} no 40px icon button`, !src.includes('w-10 h-10'));
  ok(`${f} has 44px icon button`, src.includes('w-11 h-11'));
}
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1149, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31149 ok ${pass}/${pass}`);
if (fail) process.exit(1);
