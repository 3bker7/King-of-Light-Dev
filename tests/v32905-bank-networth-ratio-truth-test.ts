// V3.2905 — Instinct daily sim «مستشار ونصائح» on V3.2898:
// bank 5807 vs treasury 2320 (2.5x) read «تتضخم» in the
// monthly report while the mail said «اتحلّت» and the stored
// fax said «تجاوزت 3 أضعاف». Root: fax resolves at <=3x,
// advisor warns at >2x unnamed. One line now names the
// current ratio band honestly in both advisor surfaces.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { bankNetWorthLineAr } from '../src/game/advisor';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2905',
  Number(GAME_VERSION.replace('V3.', '')) >= 2905, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32905-bank-networth-ratio-truth-test.ts'"));
// The exact Instinct numbers: 5807 / 2320 = 2.5x.
const at25 = bankNetWorthLineAr(5807, 2320);
ok('2.5x names more-than-double, not 3x',
  at25.includes('أكثر من ضعف') && !at25.includes('3 أضعاف'), at25);
ok('2.5x no vague inflate word', !at25.includes('تتضخم'), at25);
ok('2.5x names bank amount', at25.includes('5807'), at25);
const at35 = bankNetWorthLineAr(7000, 2000);
ok('3.5x names over 3x now', at35.includes('تجاوزت 3 أضعاف'), at35);
const at45 = bankNetWorthLineAr(9000, 2000);
ok('4.5x names multiples', at45.includes('بأضعاف'), at45);
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('no vague inflate line left', !advisor.includes('تتضخم مقابل'));
ok('both surfaces use one line',
  (advisor.match(/bankNetWorthLineAr\(bankNetWorth, input\.gold\)/g) ?? []).length >= 2);
for (const line of [at25, at35, at45])
  ok('line under 12 words', line.split(/\s+/).length < 12, line);
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
