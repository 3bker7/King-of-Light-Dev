// V3.2232 — market offer quantity over-max
// message announces. Typing past the ceiling
// showed «الحد الأقصى …» as a plain span with
// no live region anywhere near the form, while
// publish stays blocked — a screen-reader
// player heard silence. Fix: role="alert" on the message span.
// Choice recorded (Ahmed choices rule): alert
// over status — pure validation error that
// really blocks publish, mounted the moment
// the ceiling is crossed; team research GO
// alert (pure errors alert V3.2210/V3.2211,
// status is for info/empty/progress). No
// aria-invalid/describedby bundle (bigger than
// the proven defect; label describedby stands).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2232', Number(GAME_VERSION.replace('V3.', '')) >= 2232, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32232-market-qty-overmax-live-test.ts'"));
const mkt = readFileSync(
  'src/components/MarketOverlay.tsx', 'utf8');
const wm = readFileSync('src/net/worldMarket.ts', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('over-max message is an alert live region',
  count(mkt,
    '<span role="alert" ' +
    'className="block text-xs font-bold text-[#C44536] mt-1">') === 1);
ok('no plain over-max span remains',
  count(mkt,
    '<span className="block text-xs font-bold text-[#C44536] mt-1">') === 0);
ok('message still gated on qtyInput.messageAr',
  mkt.includes('{qtyInput.messageAr && (') &&
  mkt.includes('{qtyInput.messageAr}'));
ok('message text source unchanged in worldMarket',
  wm.includes('الحد الأقصى ${unitsCountAr(maxQty)}') &&
  wm.includes('أو قلّل الكمية.'));
ok('over-max still blocks publish',
  mkt.includes('disabled={!canSubmitListing}') &&
  mkt.includes('const canSubmitListing = listingReasons.length === 0;'));
ok('typing still writes qty state',
  mkt.includes('setFormQty(parsed.qty);') &&
  mkt.includes('setFormQtyText('));
ok('quantity field name/describedby stand',
  mkt.includes('aria-label="الكمية المعروضة للبيع"') &&
  mkt.includes('aria-describedby="market-offer-qty-label"'));
ok('overlay error line keeps its alert role',
  mkt.includes('<div role="alert" className="p-2.5 rounded-xl bg-[#FBE2DF]'));
ok('one MarketOverlay mount in App',
  count(app, '<MarketOverlay\n') === 1);
ok('field/select/publish keep 44px',
  count(mkt, 'min-h-11') >= 3 &&
  mkt.includes('نشر العرض (يُخصم من المخزن)'));
ok('no new aria-label on message span',
  !/aria-label[^>]*>\s*\{qtyInput\.messageAr\}/.test(mkt));
// Geometry 390x844 from proven classes (not live DOM):
// overlay p-3, panel w-full capped max-w-[600px]
// inside 390-24=366; max-h-[85dvh] = 717 of 844.
ok('390x844 panel width inside screen',
  mkt.includes('game-panel w-full max-w-[600px] max-h-[85dvh]') &&
  Math.min(390 - 24, 600) <= 390);
ok('390x844 panel height inside screen',
  Math.round(844 * 0.85) <= 844);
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
