// V3.1079 — menus as a game: goals/build panels share game-panel,
// goals chip and side menu read as game controls, close targets 40px.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const obj = read('../src/components/Objectives.tsx');
const dock = read('../src/components/BuildDock.tsx');
const top = read('../src/components/TopBar.tsx');
ok('goals chip game style', /data-ui="goals-chip"[^>]*game-chip|game-chip[^>]*data-ui="goals-chip"/.test(obj) || (/data-ui="goals-chip"/.test(obj) && /game-chip/.test(obj)));
ok('goals panel game-panel', /data-ui="goals-panel"/.test(obj) && /game-panel/.test(obj));
ok('build panel game-panel', /data-ui="build-panel"/.test(dock) && /game-panel/.test(dock));
ok('side menu game frame', /data-ui="side-menu"/.test(top) && /rounded-3xl/.test(top));
ok('goals close 40px', /w-10 h-10/.test(obj));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1079, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31079 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
