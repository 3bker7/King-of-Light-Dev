// V3.1159 — bottom-nav labels and design tier chips were 9px.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const store = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
ok('nav labels not 9px', !dock.includes('text-[9px]'));
ok('nav labels 10px', (dock.match(/text-\[10px\] font-black leading-none/g) ?? []).length >= 3);
ok('tier chips not 9px', !store.includes('text-[9px]'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1159, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31159 ok ${pass}/${pass}`);
if (fail) process.exit(1);
