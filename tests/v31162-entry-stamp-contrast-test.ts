// V3.1162 — boot/entry build stamps were 10px at 45% opacity on dark
// green, unreadable on the phone (same defect fixed in-game V3.1161).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const boot = readFileSync('src/components/BootFirstScreen.tsx', 'utf8');
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
ok('boot stamp stronger', boot.includes('boot-build-stamp pointer-events-none absolute bottom-2 left-2 z-10 text-xs font-semibold leading-[19px] text-[#FBF3DF]/75'));
ok('entry stamp stronger', entry.includes('entry-build-stamp pointer-events-none absolute bottom-2 left-2 z-10 text-xs font-semibold leading-[19px] text-[#FBF3DF]/75'));
ok('no faint stamp left', !boot.includes('text-[#FBF3DF]/45') && !entry.includes('entry-build-stamp pointer-events-none absolute bottom-2 left-2 z-10 text-[10px]'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1162, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31162 ok ${pass}/${pass}`);
if (fail) process.exit(1);
