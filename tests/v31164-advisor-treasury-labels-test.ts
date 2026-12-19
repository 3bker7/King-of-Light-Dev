// V3.1164 — advisor treasury labels: الوارد/المنصرف/الصافي and the
// month range were 10px, too small to read on the phone.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const adv = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('treasury labels readable', adv.includes('text-[11px] font-bold text-[#6F5C43]">الوارد') && adv.includes('text-[11px] font-bold text-[#6F5C43]">المنصرف') && adv.includes('text-[11px] font-bold text-[#6F5C43]">الصافي'));
ok('month range readable', adv.includes('text-[11px] font-bold text-[#6F5C43] tabular-nums-latin">\n                    يوم'));
ok('no small treasury labels left', !adv.includes('text-[10px] font-bold text-[#6F5C43]">الوارد') && !adv.includes('text-[10px] font-bold text-[#6F5C43]">المنصرف') && !adv.includes('text-[10px] font-bold text-[#6F5C43]">الصافي'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1164, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31164 ok ${pass}/${pass}`);
if (fail) process.exit(1);
