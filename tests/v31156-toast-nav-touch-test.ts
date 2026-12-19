// V3.1156 — navigable toast button was under 44px touch height.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const toasts = readFileSync('src/components/Toasts.tsx', 'utf8');
const nav = toasts.match(/onClick=\{\(\) => onFocusToast\?\.\(toast\)\}[\s\S]{0,200}?className="([^"]*)"/);
ok('navigable toast button found', Boolean(nav));
ok('navigable toast button 44px', Boolean(nav?.[1].includes('min-h-11')), nav?.[1] ?? '');
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1156, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31156 ok ${pass}/${pass}`);
if (fail) process.exit(1);
