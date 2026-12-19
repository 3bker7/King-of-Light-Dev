// V3.1167 — people's houses small lines: shipment cancel terms,
// ledger source, transport cost and king-withdraw notes were 10px,
// too small to read on the phone.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const houses = readFileSync('src/components/HousePanels.tsx', 'utf8');
ok('no 10px houses text left', !houses.includes('text-[10px]'));
ok('cancel terms readable', houses.includes('text-[11px] text-[#6F5C43] whitespace-pre-line">{s.cancelAr}'));
ok('ledger source readable', houses.includes('text-[11px] text-[#6F5C43] whitespace-pre-line">{view.ledger.sourceAr}'));
ok('transport cost readable', houses.includes('text-[11px] text-[#6F5C43]">{view.transportCostAr}'));
ok('king withdraw readable', houses.includes('text-[11px] text-[#6F5C43] whitespace-pre-line">{view.kingWithdrawAr}'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1167, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31167 ok ${pass}/${pass}`);
if (fail) process.exit(1);
