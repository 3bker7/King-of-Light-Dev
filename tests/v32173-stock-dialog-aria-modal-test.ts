// V3.2173 — stock modal dialog lacked aria-modal.
// On head V3.2172 (bec7a0ac47a52ea90c547613a2bdf0dc57d6945d)
// StockOverlay is a real modal: full-screen backdrop
// closes on outside press, panel stops propagation, close
// button inside, role="dialog" and aria-label="المخزون"
// already present — yet aria-modal was missing, unlike
// sibling backdrop dialogs. A screen reader announced
// the dialog but did not treat background as blocked.
// Choice recorded (take-the-most-suitable, احمد absent):
// one attribute only, aria-modal="true", sibling pattern
// verbatim — no behaviour, layout, visible text, economy,
// Firebase or public change. Focus trap stays out of
// scope: no sibling has one either. Tutorial safety:
// panel name «المخزون» equals the door targetAr, the
// existing behaviour; once stock-opened latches the beat
// moves to useTargetAr «اضغط مورد», which the panel
// name does not contain, and stock-used still latches
// only on selecting a real resource row inside.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2173', Number(GAME_VERSION.replace('V3.', '')) >= 2173, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32173-stock-dialog-aria-modal-test.ts'"));
const stock = readFileSync('src/components/StockOverlay.tsx', 'utf8');
const panelAt = stock.indexOf('data-ui="stock-panel"');
ok('stock panel found', panelAt >= 0);
const panelTag = stock.slice(
  stock.lastIndexOf('<div', panelAt), panelAt + 320);
ok('stock panel role dialog', panelTag.includes('role="dialog"'),
  panelTag);
ok('stock panel named المخزون',
  panelTag.includes('aria-label="المخزون"'), panelTag);
ok('stock panel aria-modal true',
  panelTag.includes('aria-modal="true"'), panelTag);
ok('backdrop still closes, panel still stops propagation',
  stock.includes('onClick={onClose}') &&
  panelTag.includes('onClick={(e) => e.stopPropagation()}'));
ok('close button named, 44px target stands',
  stock.includes('aria-label={STRINGS.modals.close}') &&
  stock.includes('w-11 h-11 rounded-full bg-[#EFE2C2]'));
// Sibling pattern the fix mirrors, still standing.
for (const f of ['MarketOverlay', 'EmbassyOverlay', 'BankOverlay',
  'WorldMapOverlay', 'DesignsStoreOverlay', 'AdvisorOverlay']) {
  const src = readFileSync(`src/components/${f}.tsx`, 'utf8');
  ok(`${f} sibling dialog semantics stand`,
    src.includes('role="dialog"') &&
    src.includes('aria-modal="true"'));
}
// Tutorial: door target equals panel name (existing
// behaviour), use target differs, used-flag latches
// only on real resource selection.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('tutorial stock door/use targets unchanged',
  tutorial.includes("targetAr: 'المخزون'") &&
  tutorial.includes("useTargetAr: 'اضغط مورد'") &&
  tutorial.includes("practiceFlag: 'stock-used'"));
ok('panel name does not contain use target',
  !'المخزون'.includes('اضغط مورد'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('stock-used latch still resource-selection only',
  app.includes('onSelectResource') &&
  app.includes("prev.includes('stock-used')"));
// Geometry 390x844 from proven classes: phone bottom
// sheet w-full (no backdrop padding below sm), panel
// max-h-[82dvh], anchored items-end justify-center.
const panelW = 390;
const panelMaxH = Math.floor(0.82 * 844);
ok('390x844 panel width 390 inside screen, no overflow',
  panelW === 390 && stock.includes('w-full sm:max-w-md'));
ok('390x844 panel max height under viewport, bottom sheet',
  panelMaxH === 692 && panelMaxH < 844 &&
  stock.includes('items-end sm:items-center justify-center') &&
  stock.includes('max-h-[82dvh]'));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population === s.citizens.length);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
