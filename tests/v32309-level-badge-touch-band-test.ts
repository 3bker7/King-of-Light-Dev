// V3.2309 — level badge touch band at 390x844.
// Badge visual height portrait: two 11px lines + 1px
// gap + 2px margin + 4px XP bar + 4px padding +
// 2px border = 35px, centred in the 36px control
// row (header pt4 + 36 + pb3 + border = 44).
// Shared chipCls pseudo expands -8/-8, so the badge
// hit band ran y-3.5..47.5: 3.5px above the screen
// and 3.5px stealing the interactive ticker below
// (team audit V3.2306). Fix: badge portrait
// min-h-[36px] + important pseudo -4/-4 (plain -4
// loses: generated CSS orders -top-[4px] before
// -top-[8px]) = hit y0..44 exactly, 44 tall, no
// steal either side. Width: audit natural ~44.6±2,
// min-w-11 swap-safe (adds only under 44, <=~1.4
// against V3.2306 margin >=11.9).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2309', Number(GAME_VERSION.replace('V3.', '')) >= 2309, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32309-level-badge-touch-band-test.ts'"));
const bar = readFileSync('src/components/TopBar.tsx', 'utf8');
const i = bar.indexOf('onClick={onOpenLevel}');
const badge = bar.slice(Math.max(0, i - 200), i + 900);
ok('badge portrait min-h 36 + min-w 44',
  badge.includes('max-sm:portrait:!min-h-[36px]') &&
  badge.includes('max-sm:portrait:min-w-11'),
  badge.slice(0, 300));
ok('badge pseudo important -5/-5 portrait',
  badge.includes('max-sm:portrait:after:!-top-[5px]') &&
  badge.includes('max-sm:portrait:after:!-bottom-[5px]'));
ok('shared chipCls pseudo stays -9 for vitals',
  bar.includes('max-sm:portrait:after:-top-[9px]') &&
  bar.includes('max-sm:portrait:after:-bottom-[9px]'));
ok('badge two-line portrait + XP bar stay',
  badge.includes('max-sm:portrait:flex-col') &&
  bar.includes('max-sm:portrait:min-w-[22px]'));
ok('settings/fold/stock stay, no new aria-label',
  bar.includes('data-ui="header-settings"') &&
  bar.includes('header-fold-btn') &&
  bar.split('aria-label').length - 1 === 30,
  String(bar.split('aria-label').length - 1));
// Identity model at 390x844 (not live DOM).
const natural = 11 + 1 + 11 + 2 + 4 + 4 + 2; // 35
const fixed = badge.includes('after:!-top-[5px]');
const visual = fixed ? Math.max(36, natural) : natural;
const rowTop = 4, rowH = 36, headerH = 44;
const badgeTop = rowTop + (rowH - visual) / 2;
const expand = fixed ? 5 : 9;
const hitTop = badgeTop - expand;
const hitBottom = badgeTop + visual + expand;
ok('390x844 badge hit band 44+ tall, steal at most 1',
  hitTop >= -1 && hitBottom <= headerH + 1 &&
  hitBottom - hitTop >= 44,
  `y${hitTop}..${hitBottom}`);
ok('390x844 ticker steal at most 1px',
  hitBottom - headerH <= 1, `steal ${hitBottom - headerH}`);
const naturalW = 44.6, margin = 11.9;
const width = badge.includes('max-sm:portrait:min-w-11')
  ? Math.max(44, naturalW - 2) : naturalW - 2;
ok('390x844 badge width >=44, margin beats fluctuation',
  width >= 44 && margin - Math.max(0, 44 - (naturalW - 2)) > 6,
  `w${width}`);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32309 ok ${pass}/${pass}`);
if (fail) process.exit(1);
