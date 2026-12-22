// V3.2220 — world-panel error banner announces.
// The worldPanelError banner in App.tsx (~:4953) was a
// plain fixed div with no live role: a screen-reader
// player whose market/embassy action was refused (or
// whose kingdom is suspended / developer-blocked) heard
// silence while a sighted player saw the refusal reason
// and its close button. Writers are real refusals
// (setWorldPanelError with errorAr / refusal lines in
// the market and embassy handlers), and handlers clear
// it first, so a repeat refusal re-announces.
// Choice recorded (Ahmed choices rule): role="alert"
// over role="status" — team research: writers are
// mostly refusals of an action the player just took
// (plus refresh failures chained from user acts and
// three informational lines), never a background
// timer; the red refusal channel stays alert as in
// V3.2210-V3.2218, while the async visitor-publish
// banner stays polite status (V3.2219). Banner only
// in this slice; the twin errorMessage divs inside the market
// and embassy overlays are the next candidate. One
// attribute only; no new aria-label (the close
// button's pre-existing label is unchanged), so no new
// tutorial glow candidate and no -used latch.
// Fix: role="alert" on the banner div only.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version is V3.2220', GAME_VERSION === 'V3.2220', GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32220-world-panel-error-alert-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
const cls =
  'className="fixed top-16 max-sm:portrait:top-[68px] left-1/2 -translate-x-1/2 z-[80] bg-[#7f1d1d] text-white px-[14px] py-2 rounded-[10px] font-bold max-w-[calc(100vw-1rem)] text-center">';
const plain = `<div dir="rtl" ${cls}\n          {worldPanelError}`;
const live = `<div dir="rtl" role="alert" ${cls}\n          {worldPanelError}`;
const count = (s: string) => app.split(s).length - 1;
ok('error banner is a live alert', count(live) === 1,
  String(count(live)));
ok('no plain error banner remains', count(plain) === 0);
ok('banner mounts once on blocked/suspended error',
  (app.match(
    /\{\(devMarketBlocked \|\| ownSuspended\) && !marketOverlayOpen && !embassyOverlayOpen && worldPanelError && \(/g)
    || []).length === 1);
ok('close button named, 44px, clears error',
  app.includes('aria-label="إغلاق رسالة الخطأ"') &&
  /aria-label="إغلاق رسالة الخطأ"[\s\S]{0,200}min-h-11 min-w-11/
    .test(app) &&
  app.includes('onClick={() => setWorldPanelError(null)}'));
ok('writers are real action refusals',
  app.includes("res.errorAr ?? 'تعذر نشر العرض'") &&
  app.includes("res.errorAr ?? 'تعذر إتمام الشراء'") &&
  app.includes("res.errorAr ?? 'تعذر إرسال طلب السفارة'"));
ok('blocked/suspended reasons written literally',
  app.includes('setWorldPanelError(DEV_MARKET_BLOCK_REASON_AR)') &&
  app.includes("setWorldPanelError('هذه المملكة مُعلّقة من الإدارة.')"));
ok('handlers clear first so repeats re-announce',
  (app.match(/setWorldPanelError\(null\)/g) || []).length >= 10);
ok('error still feeds both overlay twins',
  (app.match(/errorMessage=\{worldPanelError\}/g) || []).length === 2);
// No new aria-label on the banner itself, so no new
// tutorial glow candidate (glow scans [aria-label]).
ok('banner div carries no aria-label for glow scan',
  !/<div dir="rtl" role="alert"[^>]*aria-label/.test(app) &&
  (app.match(/aria-label="إغلاق رسالة الخطأ"/g) || []).length === 1);
ok('banner latches no -used flag',
  !/worldPanelError && \([\s\S]{0,600}-used/.test(app));
// Geometry 390x844 from proven classes (not live DOM):
// fixed, centred, max-w calc(100vw-1rem) = 374 inside
// 390, top-16 (64) / portrait 68 inside 844.
ok('390x844 banner width inside screen',
  app.includes('max-w-[calc(100vw-1rem)]') && 390 - 16 <= 390);
ok('390x844 banner top inside screen',
  app.includes('top-16 max-sm:portrait:top-[68px]') && 68 < 844);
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
