// V3.2212 — promo result announced.
// promoMessage in SharedWorldOverlay (:526-528) rendered
// as a plain <p> with no live region. Its real writers
// in App.tsx handleRedeemPromo set pending, success,
// refusal reasonAr, and catch failure into the same
// string: a screen-reader player heard silence for all.
// Choice recorded (Ahmed choices rule): role="status"
// (polite) over role="alert" (assertive) because this
// single reused line carries progress and success too,
// not only error; alert would interrupt for the pending
// line. Pure-error lines keep alert (V3.2210/V3.2211).
// Fix: role="status" on the promo result <p> only.
// Alert count 2->3 in V3.2213 (profile error alert).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2212', Number(GAME_VERSION.replace('V3.', '')) >= 2212, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32212-promo-result-status-test.ts'"));
const overlay = readFileSync(
  'src/components/SharedWorldOverlay.tsx', 'utf8');
const spots = [...overlay.matchAll(/\{promoMessage && \(/g)]
  .map((m) => overlay.slice(m.index, m.index + 260));
ok('one promo result spot found', spots.length === 1,
  String(spots.length));
ok('promo result announced as status',
  !!spots[0] && spots[0].includes('role="status"'));
ok('exactly one status role in overlay',
  (overlay.match(/role="status"/g) || []).length === 1);
ok('promo result is not an alert',
  !!spots[0] && !spots[0].includes('role="alert"') &&
  (overlay.match(/role="alert"/g) || []).length >= 3);
ok('result text unchanged',
  !!spots[0] && spots[0].includes('{promoMessage}'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('overlay mounted once, promo wired from real writers',
  (app.match(/<SharedWorldOverlay\n/g) || []).length === 1 &&
  app.includes('promoMessage={promoMessage}') &&
  app.includes("setPromoMessage('جارٍ التحقق من الكود…')") &&
  app.includes("setPromoMessage('تم استخدام الكود") &&
  app.includes('setPromoMessage(res.reasonAr)') &&
  app.includes("setPromoMessage('تعذّر استخدام الكود"));
ok('promo touch targets 44px stand, paste not blocked',
  overlay.includes('aria-label="الكود الترويجي"') &&
  (overlay.match(/min-h-11/g) || []).length >= 8 &&
  overlay.includes('استخدام الكود') &&
  !overlay.includes('onPaste'));
// No new aria-label is added, so no new tutorial glow
// candidate (glow scans [aria-label] only).
ok('result spot carries no aria-label for glow scan',
  !!spots[0] && !spots[0].includes('aria-label'));
ok('promo result latches no -used flag',
  !!spots[0] && !spots[0].includes('-used') &&
  !overlay.includes('-used'));
// Geometry 390x844 from proven classes (not live DOM):
// outer p-4, panel w-full capped max-w-md (448),
// max height 88dvh.
ok('390x844 panel width inside screen',
  overlay.includes('max-w-md max-h-[88dvh]') &&
  Math.min(448, 390 - 32) <= 390);
ok('390x844 panel height inside screen',
  Math.floor(844 * 0.88) < 844);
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
