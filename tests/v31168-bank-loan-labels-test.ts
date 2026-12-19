// V3.1168 — bank loan small lines: missed-installment label,
// collateral chips, shortfall note and principal note were 10px,
// too small to read on the phone.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const bank = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('no 10px bank text left', !bank.includes('text-[10px]'));
ok('missed label readable', bank.includes('text-[11px] font-bold text-[#8E2A1F]'));
ok('collateral chips readable', bank.includes('bg-[#EAE0C5] text-[11px] font-bold'));
ok('shortfall note readable', bank.includes('text-[11px] font-bold text-[#A83629] text-center'));
ok('principal note readable', bank.includes('text-[11px] text-[#8A5F12] mr-1'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1168, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31168 ok ${pass}/${pass}`);
if (fail) process.exit(1);
