// V3.2176 — panel-error alertdialog lacked aria-modal.
// On head V3.2175 (5ef941af6b2a46200fa4f0162de58161a309fe12)
// PanelErrorBoundary's fallback is a real modal: fixed
// full-screen backdrop (z-50, dimmed) with no outside-press
// close, one «رجوع» exit button, role="alertdialog" and an
// Arabic aria-label already present — yet aria-modal was
// missing, unlike every sibling backdrop dialog (bourse
// V3.2172, stock V3.2173, shared world V3.2175). A screen
// reader announced the alert but background stayed
// reachable in the accessibility tree behind a card the
// player cannot dismiss except by «رجوع».
// Choice recorded (take-the-most-suitable, احمد absent):
// one attribute only, aria-modal="true", sibling pattern
// verbatim — no behaviour, layout, visible text (5 words,
// under the 12-word law), economy, Firebase or public
// change. Focus trap stays out of scope: no sibling has
// one either.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2176', Number(GAME_VERSION.replace('V3.', '')) >= 2176, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32176-panel-error-alertdialog-aria-modal-test.ts'"));
const src = readFileSync(
  'src/components/PanelErrorBoundary.tsx', 'utf8');
const panelAt = src.indexOf('role="alertdialog"');
ok('alertdialog panel found', panelAt >= 0);
const panelTag = src.slice(
  src.lastIndexOf('<div', panelAt), panelAt + 420);
ok('alertdialog role stands', panelTag.includes('role="alertdialog"'),
  panelTag);
ok('alertdialog aria-modal true',
  panelTag.includes('aria-modal="true"'), panelTag);
ok('alertdialog named in plain Arabic',
  panelTag.includes(
    'aria-label="صندوق الماس قافل دلوقتي، ارجع تاني"'), panelTag);
ok('visible line under 12 words',
  'صندوق الماس قافل دلوقتي، ارجع تاني'.split(/\s+/).length < 12);
ok('backdrop blocks, no outside-press close',
  src.includes('fixed inset-0 z-50') &&
  !src.includes('onClick={this.props.onClose}\n        className="fixed'));
ok('single رجوع exit, 44px target stands',
  src.includes('onClick={this.props.onClose}') &&
  src.includes('min-h-11 px-4 py-2') &&
  src.includes('رجوع'));
// Sibling pattern the fix mirrors, still standing.
for (const f of ['MarketOverlay', 'BankOverlay', 'StockOverlay',
  'SharedWorldOverlay']) {
  const s = readFileSync(`src/components/${f}.tsx`, 'utf8');
  ok(`${f} sibling dialog semantics stand`,
    s.includes('role="dialog"') &&
    s.includes('aria-modal="true"'));
}
// Geometry 390x844 from proven classes: backdrop p-3,
// card w-full max-w-[360px] centred both axes.
const cardW = Math.min(390 - 24, 360);
ok('390x844 card width 360 inside screen, no overflow',
  cardW === 360 && cardW < 390 &&
  src.includes('justify-center p-3 bg-black/50') &&
  src.includes('w-full max-w-[360px]'));
ok('390x844 card centred, rtl stands',
  src.includes('items-center justify-center') &&
  src.includes('dir="rtl"'));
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
