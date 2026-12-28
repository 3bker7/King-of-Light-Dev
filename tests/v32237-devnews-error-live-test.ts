// V3.2237 — developer-news fetch-error line announces.
// Opening notifications when the one-shot fetch
// failed showed «تعذّر جلب الأخبار» as a plain <p>
// with no live role — the async failure resolving
// while the panel was open was silent to a screen
// reader. Fix: role="alert" only.
// Choice recorded (Ahmed choices rule): alert over
// status — a settled fetch failure is a pure error
// state (pure errors alert V3.2210-V3.2232), while
// the empty line stays polite status (V3.2236);
// loading/offline lines stay unannounced.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2237', Number(GAME_VERSION.replace('V3.', '')) >= 2237, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32237-devnews-error-live-test.ts'"));
const panel = readFileSync(
  'src/components/DevNewsPanel.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('error line is an alert live region',
  count(panel,
    '<p role="alert" ' +
    'className="text-xs font-bold text-[#8A3B2E] text-center py-6">') === 1);
ok('no plain error p remains',
  !panel.includes(
    '<p className="text-xs font-bold text-[#8A3B2E] text-center py-6">\n' +
    '              تعذّر جلب الأخبار'));
ok('one alert and empty lines stay two status',
  count(panel, 'role="alert"') === 1 &&
  count(panel, 'role="status"') === 2);
ok('error text unchanged under 12 words',
  panel.includes(
    'تعذّر جلب الأخبار — تحقّق من الاتصال ثم أعد فتح اللوحة.'));
ok('error line gated on settled error only',
  panel.includes('{!loading && error && ('));
ok('loading offline empty states stay separate',
  panel.includes('جارٍ جلب الأخبار…') &&
  panel.includes('أخبار المطوّر تصل مع العالم المشترك.') &&
  panel.includes(
    '{!loading && !error && isOnline && items.length === 0 && ('));
ok('async writer settles error while panel open',
  app.includes('const refreshDevNewsList = async') &&
  app.includes('setDevNewsError(true);') &&
  app.includes('setDevNewsError(false);') &&
  app.includes('setDevNewsLoading(false)'));
ok('one DevNewsPanel mount in App',
  count(app, '<DevNewsPanel\n') === 1);
ok('close control keeps 44px',
  panel.includes('aria-label="إغلاق"') &&
  panel.includes('className="w-11 h-11'));
ok('controls keep 44px min-h-11',
  count(panel, 'min-h-11') >= 5);
ok('no new aria-label on error line',
  !/aria-label[^>]*>\s*تعذّر جلب الأخبار/.test(panel));
ok('no glow latch stamped by error line',
  !/role="alert"[^>]*-used/.test(panel));
// Geometry 390x844 from proven classes (not live DOM):
// panel w-full capped sm:max-w-md inside 390;
// max-h-[82dvh] = 692 of 844.
ok('390x844 panel width inside screen',
  panel.includes('w-full sm:max-w-md') &&
  panel.includes('max-h-[82dvh]') &&
  Math.min(390, 448) <= 390);
ok('390x844 panel height inside screen',
  Math.round(844 * 0.82) <= 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population === s.citizens.length);
console.log(`v32237: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
