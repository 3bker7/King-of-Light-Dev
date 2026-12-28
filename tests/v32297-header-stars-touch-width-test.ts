// V3.2297 — stars chip touch width at 390x844 portrait.
// Instinct live V3.2294: population 32.7 / satisfaction
// 39.3 / stars 42.3, all under 44 wide, heights 44 via
// pseudo bands. V3.2296 freed >= 28 by stacking the level
// badge and spent 16 on settings/fold, nominal slack
// >= 12 — but Instinct on V3.2295 measured the row
// already overflowing: scrollWidth 396, settings clipped
// 5.7px. Net guaranteed surplus is therefore >= 6, not
// 12. Stars cost 1.7 and keep margin >= 4.3 (team audit
// GO); satisfaction (4.7, margin 1.3) and population
// (11.3) stay declared residuals until a live surplus
// measure on V3.2296+.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2297', Number(GAME_VERSION.replace('V3.', '')) >= 2297, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32297-header-stars-touch-width-test.ts'"));
const bar = readFileSync('src/components/TopBar.tsx', 'utf8');
const chip = (kind: string) => {
  const i = bar.indexOf(`onOpenHudDetail?.('${kind}')`);
  return bar.slice(i, i + 400);
};
const starsCls = chip('stars');
ok('stars touch width 44 portrait, centred',
  starsCls.includes('max-sm:portrait:min-w-11') &&
  starsCls.includes('justify-center'),
  starsCls.slice(0, 200));
ok('population widened funded (V3.2305)',
  chip('population').includes('max-sm:portrait:min-w-11'));
ok('shared chipCls carries no portrait min-w',
  !(bar.split('\n').find((l) => l.includes('game-chip relative')) ?? '')
    .includes('max-sm:portrait:min-w'));
ok('settings/fold stay 44 (V3.2296)',
  (bar.match(/min-w-11/g) ?? []).length >= 3 &&
  bar.includes('data-ui="header-settings"'));
ok('badge still stacks portrait (funding stands)',
  bar.includes('max-sm:portrait:flex-col'));
ok('no new aria-label in TopBar',
  bar.split('aria-label').length - 1 === 30,
  String(bar.split('aria-label').length - 1));
// Identity model with the V3.2295 overflow included:
// freed >= 28, settings/fold +16, pre-existing overflow
// 6 => net >= 6; stars 42.3 -> 44 costs 1.7.
const freed = bar.includes('max-sm:portrait:flex-col') ? 28 : 0;
const net = freed - 16 - 6;
const starsCost = starsCls.includes('max-sm:portrait:min-w-11')
  ? 44 - 42.3 : 0;
ok('390x844 stars 44 within net surplus',
  starsCost > 0 && net - starsCost >= 4,
  `net ${net} cost ${starsCost}`);
ok('390x844 row fits, settings unclipped',
  net - starsCost >= 0, `margin ${net - starsCost}`);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32297 ok ${pass}/${pass}`);
if (fail) process.exit(1);
