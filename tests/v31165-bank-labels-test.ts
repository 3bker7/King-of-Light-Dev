// V3.1165 — People's Bank labels: loan and bank-wealth tile labels
// were 10px, too small to read on the phone.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const bank = readFileSync('src/components/BankOverlay.tsx', 'utf8');
const labels = ['أصل القرض', 'المطلوب كله (أصل بس)', 'اتدفع', 'القسط القادم', 'ذهب البنك', 'قيمة سلعه في البورصة', 'أرض عنده'];
ok('bank labels readable', labels.every(l => bank.includes(`text-[11px] text-[#6F5C43] font-bold">${l}`)));
ok('no small bank labels left', labels.every(l => !bank.includes(`text-[10px] text-[#6F5C43] font-bold">${l}`)));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1165, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31165 ok ${pass}/${pass}`);
if (fail) process.exit(1);
