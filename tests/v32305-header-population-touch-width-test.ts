// V3.2305 — population chip touch width at 390x844.
// Last header chip under 44 wide portrait: population
// 32.7 (1-digit, Instinct V3.2294) / 39.4 (2-digit,
// V3.2299), height 44 via pseudo band. Stars V3.2297,
// satisfaction V3.2302; remaining identity margin >= 7.6
// (v32302), worst-case population cost 44-32.7 = 11.3,
// fluctuation ~6 — widening unfunded re-clips settings.
// Deterministic portrait funding (team audit GO, no
// assumed live surplus, no chip shrunk): vitals gap
// 1->0 over 4 gaps = 4, header gap 1->0 over 4 in-flow
// gaps = 4, header px 4->2 per side = 4. Total 12.
// Touch rects stay separate (pseudo bands vertical only);
// chips touch at gap 0, settings edge x=2.
// Margin >= 7.6 + 12 - 11.3 = 8.3 > 6 fluctuation.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2305', Number(GAME_VERSION.replace('V3.', '')) >= 2305, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32305-header-population-touch-width-test.ts'"));
const bar = readFileSync('src/components/TopBar.tsx', 'utf8');
const chip = (kind: string) => {
  const i = bar.indexOf(`onOpenHudDetail?.('${kind}')`);
  return bar.slice(i, i + 400);
};
ok('population touch width 44 portrait, centred',
  chip('population').includes('max-sm:portrait:min-w-11') &&
  chip('population').includes('justify-center'),
  chip('population').slice(0, 200));
ok('satisfaction/stars keep 44',
  chip('satisfaction').includes('max-sm:portrait:min-w-11') &&
  chip('stars').includes('max-sm:portrait:min-w-11'));
ok('shared chipCls carries no portrait min-w',
  !(bar.split(String.fromCharCode(10)).find((l) => l.includes('game-chip relative')) ?? '')
    .includes('max-sm:portrait:min-w'));
const vitalsGap0 =
  bar.includes('max-sm:portrait:gap-0 shrink-0">');
const headerGap0 =
  bar.includes('max-sm:portrait:gap-0 shrink-0 shadow-sm');
const headerPx2 = bar.includes(
  'max-sm:portrait:px-[max(0.125rem,env(safe-area-inset-left),env(safe-area-inset-right))]');
ok('vitals portrait gap 0 funds 4', vitalsGap0);
ok('header portrait gap 0 funds 4', headerGap0);
ok('header portrait px 2 funds 4', headerPx2);
ok('settings/fold/stock/badge stay',
  bar.includes('data-ui="header-settings"') &&
  bar.includes('header-fold-btn') &&
  bar.includes('max-sm:portrait:flex-col'));
ok('no new aria-label in TopBar',
  bar.split('aria-label').length - 1 === 30,
  String(bar.split('aria-label').length - 1));
// Identity model at 390x844 (not live DOM).
const funded = (vitalsGap0 ? 4 : 0) +
  (headerGap0 ? 4 : 0) + (headerPx2 ? 4 : 0);
const popCost = chip('population')
  .includes('max-sm:portrait:min-w-11') ? 44 - 32.7 : 0;
const margin = 7.6 + funded - popCost;
ok('390x844 population 44, margin beats fluctuation',
  popCost > 0 && margin > 6,
  `funded ${funded} cost ${popCost} margin ${margin}`);
ok('390x844 row fits, settings unclipped',
  margin >= 0, `margin ${margin}`);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32305 ok ${pass}/${pass}`);
if (fail) process.exit(1);
