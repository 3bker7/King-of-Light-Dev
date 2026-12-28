// V3.2823 — auth-error neighbour tests healed to current law.
// v31484 regex assumed className before {authError} with no
// role attribute; both sites now carry role="alert" first and
// whitespace-pre-line, so behaviour stands, pattern was stale.
// v32211 pinned exact V3.2211 and exactly two alerts; a third
// legitimate alert joined the overlay. Integer version floor
// and auth-spot alerts are the law, not exact counts.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2823',
  Number(GAME_VERSION.replace('V3.', '')) >= 2823, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32823-auth-error-neighbours-healed-test.ts'"));
const shared = readFileSync('src/components/SharedWorldOverlay.tsx', 'utf8');
const spots = [...shared.matchAll(/\{authError && \(/g)]
  .map((m) => shared.slice(m.index, m.index + 320));
ok('two auth error spots', spots.length === 2, String(spots.length));
ok('both spots alert + pre-line',
  spots.every((s) => s.includes('role="alert"') &&
    s.includes('whitespace-pre-line') && s.includes('{authError}')));
const lines = readFileSync('tests/v31484-auth-error-lines-test.ts', 'utf8');
ok('v31484 pattern matches role-first sites',
  lines.includes('role="alert"') || lines.includes('[^>]*'));
const alert = readFileSync('tests/v32211-auth-error-alert-test.ts', 'utf8');
ok('v32211 no exact version pin',
  !/GAME_VERSION\s*===/.test(alert));
ok('v32211 no exact alert count',
  !alert.includes('exactly two alert roles'));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
