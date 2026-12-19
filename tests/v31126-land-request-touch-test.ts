// V3.1126 — land-request decision buttons were ~24-28px touch
// targets (approve / reject / rejection reasons / back).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const src = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
const block = src.slice(src.indexOf('LAND_REJECTION_REASONS.map'), src.indexOf('Kingdom Treasury Section'));
const classes = [...block.matchAll(/className="([^"]*)"/g)].map(m => m[1]).filter(c => c.includes('rounded-lg') && (c.includes('py-') || c.includes('min-h-')));
ok('land decision buttons found', classes.length >= 4, String(classes.length));
for (const c of classes) ok(`44px target: ${c.slice(0, 40)}`, c.includes('min-h-11'), c);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1126, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31126 ok ${pass}/${pass}`);
if (fail) process.exit(1);
