// V3.1163 — entry face readability: upcoming boot stages at 45% and
// sign-in placeholders at 35% were too faint to read on the phone.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
ok('upcoming stages readable', entry.includes(": 'text-[#FBF3DF]/65'"));
ok('placeholder readable', entry.includes('placeholder:text-[#FBF3DF]/55'));
ok('no faint entry text left', !entry.includes('text-[#FBF3DF]/45') && !entry.includes('placeholder:text-[#FBF3DF]/35'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1163, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31163 ok ${pass}/${pass}`);
if (fail) process.exit(1);
