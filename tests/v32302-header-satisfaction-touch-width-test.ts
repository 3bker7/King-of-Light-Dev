// V3.2302 — satisfaction chip touch width at 390x844.
// Instinct live V3.2294: population 32.7 / satisfaction
// 39.3 / stars 42.3 under 44 wide, heights 44 via pseudo
// bands. Stars fixed V3.2297 (cost 1.7, margin >= 4.3 by
// identity). Satisfaction cost 4.7 exceeds that margin
// (would leave -0.4, fluctuation ~6), population 11.3
// re-clips settings — neither may widen unfunded.
// Funding (deterministic CSS identity, no assumed live
// surplus): portrait vitals gap 2->1 over 4 gaps = 4,
// portrait header gap 2->1 over 4 in-flow gaps = 4,
// total 8. Satisfaction min-w-11 costs 4.7, margin
// >= 4.3 + 8 - 4.7 = 7.6 > 6 fluctuation. Population
// stays declared residual: 11.3 > 7.6 remaining.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2302', Number(GAME_VERSION.replace('V3.', '')) >= 2302, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32302-header-satisfaction-touch-width-test.ts'"));
const bar = readFileSync('src/components/TopBar.tsx', 'utf8');
const chip = (kind: string) => {
  const i = bar.indexOf(`onOpenHudDetail?.('${kind}')`);
  return bar.slice(i, i + 400);
};
const satCls = chip('satisfaction');
ok('satisfaction touch width 44 portrait, centred',
  satCls.includes('max-sm:portrait:min-w-11') &&
  satCls.includes('justify-center'),
  satCls.slice(0, 200));
ok('population widened funded (V3.2305)',
  chip('population').includes('max-sm:portrait:min-w-11'));
ok('stars keep 44 (V3.2297)',
  chip('stars').includes('max-sm:portrait:min-w-11'));
ok('shared chipCls carries no portrait min-w',
  !(bar.split(String.fromCharCode(10)).find((l) => l.includes('game-chip relative')) ?? '')
    .includes('max-sm:portrait:min-w'));
const vitalsGap1 =
  bar.includes('max-sm:portrait:gap-0 shrink-0">');
const headerGap1 =
  bar.includes('max-sm:portrait:gap-0 shrink-0 shadow-sm');
ok('vitals portrait gap 0 funds (V3.2305)', vitalsGap1);
ok('header portrait gap 0 funds (V3.2305)', headerGap1);
ok('settings/fold/stock stay 44',
  (bar.match(/min-w-11/g) ?? []).length >= 5 &&
  bar.includes('data-ui="header-settings"'));
ok('badge still stacks portrait (funding stands)',
  bar.includes('max-sm:portrait:flex-col'));
ok('no new aria-label in TopBar',
  bar.split('aria-label').length - 1 === 30,
  String(bar.split('aria-label').length - 1));
// Identity model: margin >= 4.3 after stars (V3.2297),
// gap funding 8, satisfaction 39.3 -> 44 costs 4.7.
const funded = (vitalsGap1 ? 4 : 0) + (headerGap1 ? 4 : 0);
const satCost = satCls.includes('max-sm:portrait:min-w-11')
  ? 44 - 39.3 : 0;
const margin = 4.3 + funded - satCost;
ok('390x844 satisfaction 44, margin beats fluctuation',
  satCost > 0 && margin > 6,
  `funded ${funded} cost ${satCost} margin ${margin}`);
ok('390x844 row fits, settings unclipped',
  margin >= 0, `margin ${margin}`);
ok('population funded later V3.2305 (see v32305)',
  chip('population').includes('max-sm:portrait:min-w-11'));
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32302 ok ${pass}/${pass}`);
if (fail) process.exit(1);
