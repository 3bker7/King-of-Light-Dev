// V3.2135 — Fullscreen toggle:
// Settings row button showed a changing
// action text (تفعيل/إعادة المحاولة/
// الخروج) with no fixed name and no
// pressed state, and the exact status
// line under it was not tied to the
// button for a screen reader. The seven
// states (active/idle/rejected/exited
// toggleable; requesting/standalone/
// unsupported no button) must not fold
// into a false binary: fixed name
// «ملء الشاشة», aria-pressed true only
// when really active, and
// aria-describedby pointing at the exact
// status line, so idle/rejected/exited
// stay distinct in words. Retry chip is
// a one-way action, not a toggle, and
// keeps no pressed state.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.', '')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32135-fullscreen-toggle-accessible-test.ts'"));
const ctl = readFileSync(
  'src/components/FullscreenControls.tsx', 'utf8');
const at = ctl.indexOf('void controller.toggle()');
const chunk = at >= 0
  ? ctl.slice(Math.max(0, at - 420), at + 520) : '';
ok('settings toggle found', at >= 0, chunk);
ok('fixed aria-label names the feature',
  chunk.includes('aria-label="تبديل ملء الشاشة"'), chunk);
ok('aria-pressed only when really active',
  chunk.includes(
    "aria-pressed={snap.status === 'active'}"), chunk);
ok('described by exact status line',
  chunk.includes('aria-describedby="fullscreen-status"') &&
  ctl.includes('id="fullscreen-status"'), chunk);
ok('action texts unchanged',
  chunk.includes("'الخروج من ملء الشاشة'") &&
  chunk.includes("'إعادة المحاولة'") &&
  chunk.includes("'تفعيل ملء الشاشة'"), chunk);
ok('check mark when active',
  chunk.includes("{snap.status === 'active' ? '✓ ' : ''}"), chunk);
ok('touch target preserved',
  chunk.includes('min-h-11'), chunk);
// Seven states stay seven: toggleable
// four named, other three get no button,
// and every status line is distinct.
ok('toggleable states unchanged',
  ctl.includes("snap.status === 'active' ||") &&
  ctl.includes("snap.status === 'idle' ||") &&
  ctl.includes("snap.status === 'rejected' ||") &&
  ctl.includes("snap.status === 'exited'"), ctl);
const statusTexts = [...ctl.matchAll(
  /^\s{2}(active|standalone|idle|requesting|rejected|exited|unsupported):\s*\n?\s*'([^']+)'/gm)]
  .map((m) => m[2]);
ok('seven distinct status lines',
  statusTexts.length === 7 &&
  new Set(statusTexts).size === 7,
  JSON.stringify(statusTexts));
ok('status lines under 12 words',
  statusTexts.every((t) => t.split(/\s+/).length < 12),
  JSON.stringify(statusTexts));
// Retry chip: one-way request action,
// visible name, no pressed state.
const chipAt = ctl.indexOf('void controller.request()');
const chip = chipAt >= 0
  ? ctl.slice(Math.max(0, chipAt - 420), chipAt + 420) : '';
ok('retry chip is action not toggle',
  chipAt >= 0 && !chip.includes('aria-pressed') &&
  chip.includes('تفعيل ملء الشاشة'), chip);
// Tutorial caution: fixed name and all
// action texts cross no tutorial target
// either way; no generic press finishes
// any practice flag (settings-used only
// by a real setting change, V3.2087 —
// fullscreen is outside its baseline).
const tut: any = await import('../src/game/tutorial');
const labels = ['تبديل ملء الشاشة', 'ملء الشاشة', '✓ الخروج من ملء الشاشة', 'تفعيل ملء الشاشة',
  'إعادة المحاولة', 'الخروج من ملء الشاشة'];
const targets = tut.TUTORIAL_STEPS.flatMap((s: any) =>
  [s.targetAr, s.useTargetAr, s.doorTargetAr].filter(Boolean));
ok('labels cross no tutorial target',
  labels.every((l) => targets.every((t: string) =>
    !l.includes(t) && !t.includes(l))),
  JSON.stringify(targets));
const usedFlags = tut.TUTORIAL_STEPS
  .map((s: any) => s.practiceFlag)
  .filter((f: string) => f && f.endsWith('-used'));
ok('no generic press finishes any used flag',
  usedFlags.length > 0 && usedFlags.every((f: string) =>
    tut.tutorialUsePressCounts(f, 'تبديل ملء الشاشة') === false));
// Card placement 390x844 zero overlap.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 24, y: 420, w: 342, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 8, y: 90, w: 374, h: 640 }], target });
ok('390x844 zero overlap card toggle ring',
  overlap(spot, target) === 0, JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
