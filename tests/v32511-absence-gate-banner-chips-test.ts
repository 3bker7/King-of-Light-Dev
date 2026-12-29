// V3.2511 — Instinct live V3.2509: linear guidance
// tutCount=0 and bridge placement card covered the
// provinces chip 58.4% + goals chip 15.5% at 390x844.
// Team audits: (1) the measured card is the WorldCanvas
// placement banner (269.6 wide, x60.2, y125), not the
// 360-wide tutorial card; it was pinned top-12 inside
// main while the chips wrap to two rows, so it rendered
// over them. The chips floor only constrained the
// tutorial card. Fix: banner fixed below the measured
// --scene-chips-bottom. (2) The absence gate (z-120)
// covered the tutorial card (z-95) without gating it,
// and Escape closed hidden layers beneath the forced
// choice. Fix: one absenceGateShown truth gates the
// tutorial active face (presented stays armed) and
// Escape returns early while the gate is shown.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');
const app = read('src/App.tsx');
const canvas = read('src/components/WorldCanvas.tsx');
const topbar = read('src/components/TopBar.tsx');
const dock = read('src/components/BuildDock.tsx');

ok('version at least V3.2511',
  Number(GAME_VERSION.replace('V3.', '')) >= 2511, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32511-absence-gate-banner-chips-test.ts'));

// Placement banner below measured chips, both tools.
ok('banner fixed below chips bottom',
  canvas.includes('fixed top-[calc(var(--scene-chips-bottom,183px)+8px)]'));
ok('banner old top pin gone',
  !canvas.includes('absolute top-12 sm:top-3 inset-x-0'));
ok('banner identity + one cancel kept',
  canvas.includes('data-ui="active-build-banner"') &&
  canvas.includes('data-ui="build-cancel-banner"') &&
  canvas.includes('activeBuildTheme || activeBridgeKind'));

type R = { x: number; y: number; w: number; h: number };
const overlap = (a: R, b: R) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) -
    Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) -
    Math.max(a.y, b.y));

// 390x844 measured live: goals y89, provinces y139,
// chips bottom 183, banner 269.6x58 centred x60.2.
{
  const goals = { x: 52.1, y: 89, w: 325.9, h: 44 };
  const provinces = { x: 256.1, y: 139, w: 121.9, h: 44 };
  const before = { x: 60.2, y: 125, w: 269.6, h: 58 };
  const after = { ...before, y: 183 + 8 };
  ok('390 before covered provinces >50%',
    overlap(before, provinces) / (provinces.w * provinces.h) > 0.5);
  ok('390 banner zero chip overlap',
    overlap(after, goals) === 0 &&
    overlap(after, provinces) === 0);
}
// 844x390: chips one row, banner under their bottom +8.
{
  const goals = { x: 12, y: 58, w: 326, h: 44 };
  const provinces = { x: 344, y: 58, w: 122, h: 44 };
  const banner = { x: (844 - 269.6) / 2, y: 102 + 8,
    w: 269.6, h: 58 };
  ok('844 banner zero chip overlap',
    overlap(banner, goals) === 0 &&
    overlap(banner, provinces) === 0);
  ok('844 banner inside viewport',
    banner.y + banner.h < 390);
}

// Absence gate: one shown truth, tutorial gated,
// presented armed, Escape never eats hidden layers.
ok('absenceGateShown single truth',
  app.includes('const absenceGateShown = entered && absenceGate &&') &&
  app.includes("(absenceGate.status === 'untrusted' ||"));
ok('gate render uses shown truth',
  app.includes('{absenceGateShown && ('));
ok('tutorial active gated by absence gate',
  app.includes('active={entered && !absenceGateShown && !awayReport'));
ok('presented stays armed behind gate',
  app.includes('presented={entered &&\n          (tutorialOpen || !!jitStepId || !!replayStepId)}'));
const esc = app.slice(app.indexOf('const handleEscape'));
ok('escape returns early under shown gate',
  esc.indexOf('if (absenceGateShown) return;') >= 0 &&
  esc.indexOf('if (absenceGateShown) return;') <
    esc.indexOf('const layer = topmostEscapeLayer'));
ok('gate freeze + forced choice kept',
  app.includes('if (absenceGateRef.current) { carryMs = 0; return; }') &&
  app.includes('ادخل من غير حساب الغيبة') &&
  app.includes('handleAbsenceRetry'));

// Instinct V3.2510: strip cancel returned the sheet
// but the returned card pulsed forever, reading as
// still armed; bridge card never pulsed. Pulse is a
// landing cue with an expiry, for theme and bridge.
ok('theme pulse expires',
  app.includes('setTimeout(() => setPulsingTheme(null), 2400)'));
ok('bridge pulse state + expiry',
  app.includes('pulsingBridgeKind') &&
  app.includes('setTimeout(() => setPulsingBridgeKind(null), 2400)'));
ok('cancel pulses cancelled bridge',
  app.includes('setPulsingBridgeKind(cancelledBridge)'));
ok('dock pulses bridge card',
  dock.includes('pulsingBridgeKind === def.kind') &&
  dock.includes('animate-pulse'));
ok('cancel still clears both tools',
  app.includes('setActiveBuildTheme(null);\n    setActiveBridgeKind(null);'));

// Instinct V3.2510: advisor step text clipped 3px at
// 390 portrait. Reclaim 8px of portrait chrome:
// row gap 6->4, menu pill padding 12->8, advisor
// padding 8->6; touch band and text unchanged.
ok('advisor row gap reclaimed',
  topbar.includes('gap-1.5 max-sm:portrait:gap-1 max-sm:portrait:max-w-[calc(100vw-16px)]'));
ok('menu pill portrait padding reclaimed',
  topbar.includes('max-sm:portrait:px-1 max-sm:portrait:gap-0.5'));
ok('advisor portrait padding reclaimed',
  topbar.includes('max-sm:portrait:px-[3px] max-sm:portrait:gap-0.5'));
ok('advisor touch band kept',
  topbar.includes('max-sm:portrait:after:-inset-y-[5px]') &&
  topbar.includes('min-w-0 truncate'));

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK' } as never);
ok('sim60 finite', Number.isFinite(s.gold) &&
  s.citizens.length > 0);
console.log(`sim60 gold=${s.gold} pop=${s.citizens.length}`);
console.log(`${pass}/${pass + fail}`);
if (fail) process.exit(1);
