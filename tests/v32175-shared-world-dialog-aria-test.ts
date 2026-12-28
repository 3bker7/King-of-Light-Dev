// V3.2175 — shared-world modal lacked dialog semantics.
// On head V3.2174 (751e9895b243754dd63bb3c417ea3cb4a1ee1c75, bank slice; defect proven on V3.2173 cd67658c)
// SharedWorldOverlay is a real modal: full-screen
// backdrop closes on outside press, panel stops
// propagation, named 44px close button inside, visible
// heading «العالم المشترك» — yet the panel had no
// role="dialog", no aria-modal and no aria-label,
// unlike every sibling backdrop dialog. A screen
// reader never announced the dialog opening and did
// not treat the background as blocked.
// Choice recorded (take-the-most-suitable, احمد absent):
// three attributes only, sibling pattern verbatim —
// no behaviour, layout, visible text, economy,
// Firebase or public change. Focus trap stays out of
// scope: no sibling has one either. Tutorial safety:
// no tutorial target contains «العالم المشترك» and the
// name contains no tutorial target, so no glow is
// stolen and no -used flag can latch from this panel.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2175', Number(GAME_VERSION.replace('V3.', '')) >= 2175, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32175-shared-world-dialog-aria-test.ts'"));
const shared = readFileSync(
  'src/components/SharedWorldOverlay.tsx', 'utf8');
const panelAt = shared.indexOf('data-ui="shared-panel"');
ok('shared panel found', panelAt >= 0);
const panelTag = shared.slice(
  shared.lastIndexOf('<div', panelAt), panelAt + 320);
ok('shared panel role dialog', panelTag.includes('role="dialog"'),
  panelTag);
ok('shared panel aria-modal true',
  panelTag.includes('aria-modal="true"'), panelTag);
ok('shared panel named العالم المشترك',
  panelTag.includes('aria-label="العالم المشترك"'), panelTag);
ok('visible heading still العالم المشترك',
  shared.includes('العالم المشترك\n              </h2>'));
ok('backdrop still closes, panel still stops propagation',
  shared.includes('onClick={onClose}') &&
  panelTag.includes('onClick={(e) => e.stopPropagation()}'));
ok('close button named, 44px target stands',
  shared.includes('aria-label="إغلاق"') &&
  shared.includes('w-11 h-11 rounded-full bg-white/15'));
// Sibling pattern the fix mirrors, still standing.
for (const f of ['MarketOverlay', 'EmbassyOverlay', 'BankOverlay',
  'WorldMapOverlay', 'DesignsStoreOverlay', 'AdvisorOverlay',
  'StockOverlay', 'Modals']) {
  const src = readFileSync(`src/components/${f}.tsx`, 'utf8');
  ok(`${f} sibling dialog semantics stand`,
    src.includes('role="dialog"') &&
    src.includes('aria-modal="true"'));
}
// Tutorial: panel name intersects no glow target either
// way, and opening this panel latches no -used flag.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutorial.matchAll(
  /(?:targetAr|useTargetAr|doorTargetAr): '([^']+)'/g)]
  .map((m) => m[1]).filter(Boolean);
ok('tutorial targets parsed', targets.length > 20,
  String(targets.length));
ok('panel name intersects no tutorial target',
  targets.every((t) => !'العالم المشترك'.includes(t) &&
    !t.includes('العالم المشترك')));
const app = readFileSync('src/App.tsx', 'utf8');
ok('shared world mount still conditional, closes by state',
  app.includes('{sharedWorldOpen && (') &&
  app.includes('onClose={() => { setSharedWorldOpen(false);'));
// Geometry 390x844 from proven classes: backdrop p-4
// (16px each side), panel w-full max-w-md (448 cap),
// max-h-[88dvh], centred items-center justify-center.
const panelW = Math.min(390 - 32, 448);
const panelMaxH = Math.floor(0.88 * 844);
ok('390x844 panel width 358 inside screen, no overflow',
  panelW === 358 && shared.includes('w-full max-w-md') &&
  shared.includes('p-4 bg-black/55'));
ok('390x844 panel max height under viewport, centred',
  panelMaxH === 742 && panelMaxH < 844 &&
  shared.includes('items-center justify-center') &&
  shared.includes('max-h-[88dvh]'));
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
