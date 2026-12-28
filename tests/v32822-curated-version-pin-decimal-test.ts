// V3.2822 — curated tests comparing GAME_VERSION via parseFloat
// fail forever once the minor passes four digits (3.2821 < 3.5).
// No curated file may carry a decimal version threshold above
// the current decimal reading; integer compare is the law.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2822',
  Number(GAME_VERSION.replace('V3.', '')) >= 2822, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32822-curated-version-pin-decimal-test.ts'"));
const curated = [...runner.matchAll(/'(tests\/[^']+)'/g)]
  .map((m) => m[1]);
const currentDecimal = parseFloat(GAME_VERSION.slice(1));
const bad: string[] = [];
for (const file of new Set(curated)) {
  let src = '';
  try { src = readFileSync(file, 'utf8'); } catch { continue; }
  for (const m of src.matchAll(
    /parseFloat\(GAME_VERSION\.slice\(1\)\)\s*>=\s*([\d.]+)/g)) {
    if (parseFloat(m[1]) > currentDecimal) bad.push(`${file}:${m[1]}`);
  }
}
ok('no curated decimal version pin above current',
  bad.length === 0, bad.slice(0, 5).join(','));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
