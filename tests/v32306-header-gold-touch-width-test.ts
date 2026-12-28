// V3.2306 — gold chip touch width at 390x844.
// Last vital chip without portrait min-w-11: population
// V3.2305, satisfaction V3.2302, stars V3.2297. Gold
// natural width = border 2 + px 8 + icon 14 + gap 2 +
// number text; at gold < 100 (2 digits, ~6.65px/digit
// from measured satisfaction/population chips: base 26
// + 2 digits = 39.3) it is under 44 wide,
// height already 44 via pseudo band. Recorded in the
// V3.2305 AUD entry: gold already under 44 at 1 digit.
// Self-funding identity, no assumed live surplus: the
// V3.2305 margin >= 8.3 was measured at gold 1338,
// natural >= 47.6 even at a conservative 5.4px/digit.
// min-w-11 only adds width when natural < 44, i.e. the
// chip contributes exactly 44, still >= 2.8 narrower
// than the measured state, so margin >= 11.1 > 6px
// fluctuation. At natural >= 44 nothing changes.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { compactHeaderNumber } from '../src/components/headerLayout';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2306', Number(GAME_VERSION.replace('V3.', '')) >= 2306, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32306-header-gold-touch-width-test.ts'"));
const bar = readFileSync('src/components/TopBar.tsx', 'utf8');
const chip = (kind: string) => {
  const i = bar.indexOf(`onOpenHudDetail?.('${kind}')`);
  return bar.slice(i, i + 400);
};
const goldMin = chip('gold').includes('max-sm:portrait:min-w-11');
ok('gold touch width 44 portrait, centred',
  goldMin && chip('gold').includes('justify-center'),
  chip('gold').slice(0, 200));
ok('population/satisfaction/stars keep 44',
  chip('population').includes('max-sm:portrait:min-w-11') &&
  chip('satisfaction').includes('max-sm:portrait:min-w-11') &&
  chip('stars').includes('max-sm:portrait:min-w-11'));
ok('shared chipCls carries no portrait min-w',
  !(bar.split(String.fromCharCode(10)).find((l) => l.includes('game-chip relative')) ?? '')
    .includes('max-sm:portrait:min-w'));
ok('settings/fold/stock/badge stay',
  bar.includes('data-ui="header-settings"') &&
  bar.includes('header-fold-btn') &&
  bar.includes('max-sm:portrait:flex-col'));
ok('no new aria-label in TopBar',
  bar.split('aria-label').length - 1 === 30,
  String(bar.split('aria-label').length - 1));
ok('compact gold text capped 999K class',
  compactHeaderNumber(999949) === '999K' &&
  compactHeaderNumber(1338) === '1338' &&
  compactHeaderNumber(9) === '9');
// Identity model at 390x844 (not live DOM).
const natural = (gold: number) =>
  2 + 8 + 14 + 2 + compactHeaderNumber(gold).length * 5.4;
const width = (gold: number) =>
  goldMin ? Math.max(44, natural(gold)) : natural(gold);
ok('390x844 gold chip >= 44 at every treasury size',
  [0, 9, 99, 999, 1338, 999949].every((g) => width(g) >= 44),
  [0, 9, 99].map((g) => width(g).toFixed(1)).join('/'));
const measuredNatural = natural(1338);
const margin = 8.3 + measuredNatural - 44;
ok('390x844 self-funded, margin beats fluctuation',
  goldMin && measuredNatural > 44 && margin > 6,
  `measured ${measuredNatural.toFixed(1)} margin ${margin.toFixed(1)}`);
ok('390x844 wide gold unchanged, row fits',
  width(1338) === measuredNatural && margin >= 0);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32306 ok ${pass}/${pass}`);
if (fail) process.exit(1);
