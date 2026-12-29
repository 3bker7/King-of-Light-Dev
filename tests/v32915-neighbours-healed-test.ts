// V3.2915 — stale neighbours healed to current law.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2915',
  Number(GAME_VERSION.replace('V3.', '')) >= 2915, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32915-neighbours-healed-test.ts'"));
const files = [
  'tests/v32562-entry-button-stamp-test.ts',
  'tests/v32563-carpenter-saw-station-test.ts',
  'tests/v3902-satisfaction-collapse-floor-pin-test.ts',
  'tests/v3904-build-category-search-literal-test.ts',
  'tests/v3907-play-hour-ready-same-tick-test.ts',
  'tests/v3919-advisor-derived-marriage-limits-test.ts',
];
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  ok(`${f} no exact version pin`, !s.split('\n').some(l => !l.includes('includes(') && !/^\s*["']GAME_VERSION/.test(l) && /GAME_VERSION\s*===\s*'V3\.\d+'/.test(l)));
}
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
