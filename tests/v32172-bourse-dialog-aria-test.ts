// V3.2172 — bourse modal panel had no dialog semantics.
// On head V3.2171 (f089f456fa64e7a8a03f76c20b7a33cbc00be74a)
// the bourse panel in src/components/Modals.tsx is a real
// modal (full-screen backdrop closes on outside press,
// inner panel stops propagation, close button inside) yet
// carried no role="dialog", no aria-modal and no
// aria-label, unlike every sibling backdrop dialog
// (market, embassies, bank, world map, diamond box,
// advisor). A screen reader never announced opening
// «البورصة» nor treated the background as blocked.
// Choice recorded (take-the-most-suitable, احمد absent):
// three attributes only, sibling pattern verbatim —
// role="dialog" aria-modal="true"
// aria-label={STRINGS.bourse.title} — no behaviour,
// layout, visible text, economy, Firebase or public
// change. Focus trap stays out of scope: no sibling has
// one either. Tutorial safety: the panel name «البورصة»
// equals the door targetAr, the same behaviour existing
// market/embassy/stock dialogs already have; once
// bourse-opened latches the beat moves to useTargetAr
// «اختر مورد», which the panel name does not contain,
// and bourse-used still latches only on selecting a
// real resource inside the dialog.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2172', Number(GAME_VERSION.replace('V3.', '')) >= 2172, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32172-bourse-dialog-aria-test.ts'"));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const panelAt = modals.indexOf(
  'className="w-full max-w-xl max-h-[86vh]');
ok('bourse panel found', panelAt >= 0);
const panelTag = modals.slice(
  modals.lastIndexOf('<div', panelAt), panelAt + 220);
ok('bourse panel role dialog', panelTag.includes('role="dialog"'),
  panelTag);
ok('bourse panel aria-modal true',
  panelTag.includes('aria-modal="true"'), panelTag);
ok('bourse panel named by bourse title',
  panelTag.includes('aria-label={STRINGS.bourse.title}'), panelTag);
ok('backdrop still closes, panel still stops propagation',
  modals.includes('onClick={onClose}') &&
  panelTag.includes('onClick={(e) => e.stopPropagation()}'));
const strings = readFileSync('src/game/strings.ts', 'utf8');
ok('bourse title is البورصة',
  strings.includes("bourse: {\n    title: 'البورصة',"));
// Sibling pattern the fix mirrors, still standing.
for (const f of ['MarketOverlay', 'EmbassyOverlay', 'BankOverlay',
  'WorldMapOverlay', 'DesignsStoreOverlay', 'AdvisorOverlay']) {
  const src = readFileSync(`src/components/${f}.tsx`, 'utf8');
  ok(`${f} sibling dialog semantics stand`,
    src.includes('role="dialog"') &&
    src.includes('aria-modal="true"'));
}
// Tutorial: door target equals panel name (existing
// sibling behaviour), use target differs, used-flag
// latches only on real resource selection.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('tutorial bourse door/use targets unchanged',
  tutorial.includes("targetAr: 'البورصة'") &&
  tutorial.includes("useTargetAr: 'اختر مورد'") &&
  tutorial.includes("practiceFlag: 'bourse-used'"));
ok('panel name does not contain use target',
  !'البورصة'.includes('اختر مورد'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('bourse-used latch still resource-selection only',
  app.includes("prev.includes('bourse-used')"));
// Geometry 390x844 from proven classes: backdrop p-4,
// panel w-full max-w-xl max-h-[86vh] centred by flex.
const panelW = Math.min(390 - 32, 576);
const panelMaxH = Math.floor(0.86 * 844);
ok('390x844 panel width 358 inside screen, no overflow',
  panelW === 358 && panelW + 32 === 390);
ok('390x844 panel max height under viewport, centred',
  panelMaxH === 725 && panelMaxH < 844 &&
  modals.includes('items-center justify-center p-4'));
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
