// V3.1138 — app banner buttons under 44px touch targets.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const src = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const banner = src.slice(src.indexOf('first-minute guidance'), src.indexOf('side backup return'));
const buttons = [...banner.matchAll(/<button[\s\S]{0,250}?className="([^"]*)"/g)].map(m => m[1]);
ok('banner buttons found', buttons.length >= 4, String(buttons.length));
const small = buttons.filter(c => !c.includes('min-h-11'));
ok('all banner buttons 44px', small.length === 0, small.map(c => c.slice(0, 60)).join(' | '));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1138, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31138 ok ${pass}/${pass}`);
if (fail) process.exit(1);
