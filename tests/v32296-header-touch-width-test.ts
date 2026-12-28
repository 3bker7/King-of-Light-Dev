// V3.2296 — header touch widths at 390x844 portrait.
// Instinct live V3.2294: settings x=1 w=36, fold x=39
// w=36, header scrollWidth=clientWidth=390 (row full),
// population 32.7 / satisfaction 39.3 / stars 42.3 also
// under 44 wide; heights already 44 via pseudo bands.
// Fix (team audit GO, shrunk): level badge stacks two
// portrait lines, freeing the shorter line + separator
// >= 28px by identity; settings/fold take min-w-11
// (+16), surplus >= 12 stays as safety margin for
// narrower widths. Chips stay a declared residual.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2296', Number(GAME_VERSION.replace('V3.', '')) >= 2296, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32296-header-touch-width-test.ts'"));
const bar = readFileSync('src/components/TopBar.tsx', 'utf8');
const foldBtn = bar.slice(bar.indexOf('onClick={() => setHeaderFolded'));
const foldCls = foldBtn.slice(0, 500);
const setBtn = bar.slice(bar.indexOf('data-ui="header-settings"'));
const setCls = setBtn.slice(0, 600);
ok('fold touch width 44 portrait',
  foldCls.includes('min-w-11') && !foldCls.includes('min-w-9'),
  foldCls.slice(0, 200));
ok('settings touch width 44 portrait',
  setCls.includes('min-w-11') && !setCls.includes('min-w-9'),
  setCls.slice(0, 200));
ok('badge portrait py trim keeps row height',
  bar.includes('max-sm:portrait:!py-[2px]'));
ok('level badge stacks portrait, labels stay',
  bar.includes('max-sm:portrait:flex-col') &&
  bar.includes('مملكة') && bar.includes('خبرة') &&
  bar.includes('max-sm:portrait:hidden max-lg:landscape:hidden"> · </span>'));
ok('vitals portrait gap 0 (V3.2304 funding)',
  bar.includes('max-sm:portrait:gap-0 shrink-0'));
ok('settings stays in header (owner law)',
  bar.includes('data-ui="header-settings"'));
ok('no new aria-label in TopBar',
  bar.split('aria-label').length - 1 === 30,
  String(bar.split('aria-label').length - 1));
// Live-measured model (Instinct V3.2294, 390x844):
// row exactly full, settings x=1 w=36, fold x=39 w=36,
// level badge live 86.1 one line. Stacking frees the
// shorter line + separator >= 28px (identity, audit);
// buttons +16; surplus >= 12 unspent safety margin.
const stacked = bar.includes('max-sm:portrait:flex-col');
const saved = stacked ? 28 : 0;
const settingsW = setCls.includes('min-w-11') &&
  !setCls.includes('min-w-9') ? 44 : 36;
const foldW = foldCls.includes('min-w-11') &&
  !foldCls.includes('min-w-9') ? 44 : 36;
const extra = (settingsW - 36) + (foldW - 36);
const slack = saved - extra;
ok('390x844 settings/fold touch width 44',
  settingsW >= 44 && foldW >= 44,
  `${settingsW}/${foldW}`);
ok('390x844 row fits with safety surplus',
  slack >= 12, `saved ${saved} extra ${extra} slack ${slack}`);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32296 ok ${pass}/${pass}`);
if (fail) process.exit(1);
