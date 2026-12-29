// V3.2926 — plain bank anchors follow current short wording.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2926',
  Number(GAME_VERSION.replace('V3.', '')) >= 2926, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32926-plain-bank-current-law-test.ts'"));
const bank = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('disabled reason names missing pledge value', bank.includes('ناقص رهن بقيمة'));
const logic = readFileSync('src/game/bank.ts', 'utf8');
ok('term error is short and plain', logic.includes('المدة ${LOAN_TERMS'));
const legacy = readFileSync('tests/v3231-plain-bank-test.ts', 'utf8');
ok('legacy anchors healed', legacy.includes('ناقص رهن بقيمة') && !legacy.includes("'احتياطي البنك'"));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
