// V3.1116 — story side arrows were 38px touch targets.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
const side = /\.lore-side\{[^}]*\}/.exec(css)?.[0] ?? '';
ok('lore side width 44px', side.includes('width:44px'), side);
ok('lore side height 44px', side.includes('height:44px'), side);
ok('no sub-40 square buttons in css', !/width:(2\d|3\d)px;height:(2\d|3\d)px/.test(css));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1116, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31116 ok ${pass}/${pass}`);
if (fail) process.exit(1);
