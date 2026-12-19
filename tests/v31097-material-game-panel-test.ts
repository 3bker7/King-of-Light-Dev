// V3.1097 — material as a game home: game-panel, hero, 44px.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const e = readFileSync(new URL('../src/components/MaterialRequirementsCard.tsx', import.meta.url), 'utf8');
ok('panel game-panel', /data-ui="material-panel"/.test(e) && /game-panel/.test(e));
ok('summary touch', /summary className="min-h-11/.test(e));
ok('no 32px chips', !/min-h-\[32px\]/.test(e));
ok('chips 44px', (e.match(/min-h-\[44px\]/g) ?? []).length >= 4);
ok('actions 44px', (e.match(/min-h-11/g) ?? []).length >= 3);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1097, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31097 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
