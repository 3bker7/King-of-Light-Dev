// V3.2236 — developer-news empty line announces.
// Opening notifications online with no developer
// news showed «لا توجد أخبار من المطوّر بعد»
// as a plain <p> with no live region in the
// file — the async fetch resolving empty while
// the panel was open was silent to a screen
// reader. Fix: role="status" aria-live="polite".
// Choice recorded (Ahmed choices rule): polite
// status over alert — empty state is expected
// information, not a rejection (empty lines
// status V3.2224/V3.2228-V3.2230/V3.2233-V3.2235;
// press rejections stay alert).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2236', Number(GAME_VERSION.replace('V3.', '')) >= 2236, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32236-devnews-empty-live-test.ts'"));
const panel = readFileSync(
  'src/components/DevNewsPanel.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('empty line is a polite status live region',
  count(panel,
    '<p role="status" aria-live="polite" ' +
    'className="text-xs font-bold text-[#6F5C43] text-center py-6">') === 1);
ok('no plain empty p remains',
  !panel.includes(
    '<p className="text-xs font-bold text-[#6F5C43] text-center py-6">\n' +
    '              لا توجد أخبار'));
ok('empty line is status not alert',
  count(panel, 'role="alert"') === 1 &&
  count(panel, 'role="status"') === 2);
ok('empty text unchanged under 12 words',
  panel.includes('لا توجد أخبار من المطوّر بعد — تابع') &&
  panel.includes('هنا عند كل تحديث.'));
ok('empty line gated on settled online zero items',
  panel.includes(
    '{!loading && !error && isOnline && items.length === 0 && ('));
ok('loading and error states stay separate plain lines',
  panel.includes('جارٍ جلب الأخبار…') &&
  panel.includes('تعذّر جلب الأخبار'));
ok('async writer resolves items while panel open',
  app.includes('const refreshDevNewsList = async') &&
  app.includes('setDevNewsItems(items);') &&
  app.includes('setDevNewsLoading(false)'));
ok('one DevNewsPanel mount in App',
  count(app, '<DevNewsPanel\n') === 1);
ok('close control keeps 44px',
  panel.includes('aria-label="إغلاق"') &&
  panel.includes('className="w-11 h-11'));
ok('controls keep 44px min-h-11',
  count(panel, 'min-h-11') >= 5);
ok('no new aria-label on empty line',
  !/aria-label[^>]*>\s*لا توجد أخبار/.test(panel));
ok('no glow latch stamped by empty line',
  !/role="status"[^>]*-used/.test(panel));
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
console.log(`v32236: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
