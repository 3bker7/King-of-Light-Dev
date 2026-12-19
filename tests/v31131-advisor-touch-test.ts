// V3.1131 — remaining advisor buttons were under 44px touch targets.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const src = readFileSync(new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
// every button className in the advisor must carry a 44px target
const buttons = [...src.matchAll(/<button[\s\S]{0,600}?className=(?:"([^"]*)"|\{`([^`]*)`\})/g)].map(m => m[1] ?? m[2] ?? '');
ok('advisor buttons found', buttons.length >= 15, String(buttons.length));
const small = buttons.filter(c => !c.includes('min-h-11') && !(c.includes('h-11') && c.includes('w-11')));
ok('all advisor buttons 44px', small.length === 0, small.map(c => c.slice(0, 50)).join(' | '));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1131, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31131 ok ${pass}/${pass}`);
if (fail) process.exit(1);
