// V3.1242 — performance settings readable text: the player-facing
// smoothness, graphics-quality and overlay lines in perf.tsx were
// still 11px, the last small text left in src. Raise to text-xs.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const face = readFileSync('src/components/perf.tsx', 'utf8');
ok('no 11px player text in perf', !face.includes('text-[11px]'),
  `${(face.match(/text-\[11px\]/g) ?? []).length} places`);
ok('smoothness label readable', /text-xs font-extrabold leading-none whitespace-nowrap/.test(face));
ok('quality menu readable', !/text-\[11px\] font-bold text-\[#A7D8CE\]/.test(face));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1242, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31242 ok ${pass}/${pass}`);
if (fail) process.exit(1);
