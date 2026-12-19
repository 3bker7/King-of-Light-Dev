// V3.1155 — entry sign-out buttons were under 44px touch height.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const signOutButtons = [...entry.matchAll(/onClick=\{handleSignOut\}[\s\S]{0,300}?className="([^"]*)"/g)];
ok('two entry sign-out buttons found', signOutButtons.length === 2, String(signOutButtons.length));
ok('sign-out buttons 44px', signOutButtons.every((m) => m[1].includes('min-h-11')), signOutButtons.map((m) => m[1]).join(' | '));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1155, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31155 ok ${pass}/${pass}`);
if (fail) process.exit(1);
