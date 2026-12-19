// V3.1084 — palace offices as a game home: game-panel frame,
// hero header, 44px office tabs, 40px close.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const p = read('../src/components/PalaceOfficesOverlay.tsx');
ok('palace panel game-panel', /data-ui="palace-panel"/.test(p) && /game-panel/.test(p));
ok('palace hero header', /data-ui="palace-hero"/.test(p) && /game-hero/.test(p));
ok('office tabs 44px pill', /min-h-11[^`]*rounded-full/.test(p));
ok('close 40px', /w-10 h-10 rounded-full/.test(p));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1084, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31084 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
