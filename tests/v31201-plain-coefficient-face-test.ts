// V3.1201 — no coefficient/range/randomness jargon on player face.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const chains = read('../src/game/chains.ts');
const coin = read('../src/game/kingsCoin.ts');
const face = (s: string) => s.split('\n').filter(l => /Ar:/.test(l)).join('\n');

ok('no coefficient jargon', !/المعامل/.test(face(chains)));
ok('no raw coefficient bracket', !/\[0\.65-1\.35\]/.test(face(chains)));
ok('no range jargon', !/نطاق/.test(face(chains) + face(coin)));
ok('no randomness jargon', !/عشوائية/.test(face(chains)));
ok('no system-computes jargon', !/يحسبه النظام/.test(face(coin)));
ok('plain wage bounds kept', /بين 65٪ و135٪/.test(chains));
ok('plain coin bounds kept', /بين 8 ذهب و12 ذهب/.test(coin)); // V3.1649 named bounds

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1201, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31201 ok ${pass}/${pass}`);
if (fail) process.exit(1);
