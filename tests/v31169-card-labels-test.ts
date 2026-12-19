// V3.1169 — card small lines: building footprint/level and the
// no-charge note, citizen resolved chip, and absence event month
// were 10px, too small to read on the phone.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const building = readFileSync('src/components/BuildingInfoCard.tsx', 'utf8');
const citizen = readFileSync('src/components/CitizenCard.tsx', 'utf8');
const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
ok('no 10px building card text left', !building.includes('text-[10px]'));
ok('footprint level readable', building.includes('text-[11px] font-bold text-white/85'));
ok('no-charge note readable', building.includes('text-[11px] font-bold text-center text-[#6F5C43]'));
ok('no 10px citizen card text left', !citizen.includes('text-[10px]'));
ok('resolved chip readable', citizen.includes('px-1.5 py-0.5 text-[11px] font-extrabold'));
ok('no 10px absence text left', !away.includes('text-[10px]'));
ok('event month readable', away.includes('shrink-0 text-[11px] text-[#7A674D] tabular-nums-latin'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1169, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31169 ok ${pass}/${pass}`);
if (fail) process.exit(1);
