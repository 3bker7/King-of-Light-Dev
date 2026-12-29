// V3.2913 — player face uses plain words, every line under 12 words.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2913', Number(GAME_VERSION.replace('V3.', '')) >= 2913, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32913-plain-face-text-test.ts'"));
const bourse = readFileSync('src/components/BoursePanel.tsx', 'utf8');
const chains = readFileSync('src/game/chains.ts', 'utf8');
const insolvency = readFileSync('src/game/insolvency.ts', 'utf8');
ok('no technical scale name on bourse face', !bourse.includes('ميزان المملكة'));
ok('plain prices and wages title', bourse.includes('حال الأسعار والأجور'));
ok('no technical scale name in help card', !chains.includes("titleAr: 'ميزان المملكة'"));
ok('no bookkeeping insolvency phrase', !insolvency.includes('إعسار دفتري') && !insolvency.includes('صافي\\nمركز سالب'));
ok('plain closure reason', insolvency.includes('بعد ديون طويلة'));
ok('plain wage payment line', insolvency.includes('الأجور المتأخرة اتدفعت أولًا'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
