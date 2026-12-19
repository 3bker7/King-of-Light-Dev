// V3.1157 — remedy link was under 44px touch height.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const css = readFileSync('src/index.css', 'utf8');
const nav = css.match(/\.remedy-link \{([^}]*)\}/);
ok('remedy link found', Boolean(nav));
ok('remedy link 44px', Boolean(nav?.[1].includes('min-height: 44px')), nav?.[1] ?? '');
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1157, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31157 ok ${pass}/${pass}`);
if (fail) process.exit(1);
