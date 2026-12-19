// V3.1111 — demolish/store/export/save/sync buttons were small
// touch targets -> 44px.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

const inspector = read('../src/components/Inspector.tsx');
ok('demolish 44px', inspector.includes('min-h-11 w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl border border-[#DFB9B3]'));
ok('open diamond store 44px', inspector.includes('min-h-11 w-full px-2.5 py-2 rounded-lg bg-[#14524A]'));

const modals = read('../src/components/Modals.tsx');
ok('export save 44px', modals.includes('min-h-11 flex-1 px-3 py-2 rounded-xl bg-[#14524A]'));
ok('profile save 44px', modals.includes('min-h-11 w-full py-1.5 px-3 rounded-lg bg-[#EFE2C2]'));

const shared = read('../src/components/SharedWorldOverlay.tsx');
ok('sync now 44px', shared.includes('h-11 w-11 flex items-center justify-center rounded-lg bg-[#EFE2C2]'));
ok('shared profile save 44px', shared.includes('min-h-11 w-full py-1.5 px-3 rounded-lg bg-[#EFE2C2]'));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1111, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31111 ok ${pass}/${pass}`);
if (fail) process.exit(1);
