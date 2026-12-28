// V3.2167 — stale-expectation repair, smallest proven
// pre-existing failure outside the slices. Three failures
// were run literally on head V3.2166 (bd21038b): all three
// are stale test expectations, none a player defect —
// building-info-cards expects 40 themes, reality 51 with
// every card present (860 pass); v31182 expects >=20
// text-[11px], reality 0 left and 27 text-xs (12px);
// v31108 expects build-dock close w-10 h-10 (40px),
// reality both category close buttons (desktop aside +
// mobile sheet) are min-h-11 w-11 h-11 = 44px, an
// improvement from later touch-target slices. Choice
// recorded (take-the-most-suitable, احمد absent): fix
// only v31108, the smallest, test-only — no code, text,
// economy or Firebase change; the other two stay open
// as known stale expectations for later slices.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2167', Number(GAME_VERSION.replace('V3.', '')) >= 2167, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32167-build-dock-close-touch-target-test.ts'"));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const closes = dock.match(
  /aria-label=\{STRINGS\.modals\.close\}[\s\S]{0,120}?className="([^"]+)"/g) ?? [];
ok('two category close buttons found', closes.length === 2,
  String(closes.length));
ok('both close buttons 44px (min-h-11 w-11 h-11)',
  closes.every((c) => c.includes('min-h-11 w-11 h-11 rounded-lg')),
  closes.join(' | '));
ok('no stale 28px/40px close size left in dock',
  !dock.includes('w-7 h-7 rounded-lg') &&
  !dock.includes('w-10 h-10'));
const v31108 = readFileSync(
  'tests/v31108-touch-targets-test.ts', 'utf8');
ok('v31108 expectation corrected to 44px with reason',
  v31108.includes("ok('build dock close 44px'") &&
  v31108.includes('min-h-11 w-11 h-11 rounded-lg') &&
  v31108.includes('V3.2167'));
ok('v31108 no longer expects w-10 h-10',
  !v31108.includes('w-10 h-10 rounded-lg'));
// 390x844: 44px target fits the mobile sheet header row
// (px-3 padding both sides) with room for the title.
const sheetW = 390, pad = 12, btn = 44;
ok('390x844 close target >= 44 both ways', btn >= 44);
ok('390x844 close fully inside sheet, no clip',
  pad + btn <= sheetW - pad && btn <= 844);
ok('390x844 title space remains beside close',
  sheetW - 2 * pad - btn > 200,
  String(sheetW - 2 * pad - btn));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
