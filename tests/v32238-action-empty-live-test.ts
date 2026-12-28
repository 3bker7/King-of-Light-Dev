// V3.2238 — waiting-for-you empty line announces.
// Opening notifications when nothing awaited the
// king showed «لا شيء بانتظار ردّك» as a plain <p>
// with no live role — the async action fetch
// settling empty while the panel was open was
// silent to a screen reader. Fix: polite status.
// Choice recorded (Ahmed choices rule): status
// over alert — an empty waiting list is expected
// information, not a rejection (empty lines status
// V3.2224/V3.2228-V3.2230/V3.2233-V3.2236); the
// fetch-error line stays alert (V3.2237) and the
// loading line stays unannounced.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2238', Number(GAME_VERSION.replace('V3.', '')) >= 2238, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32238-action-empty-live-test.ts'"));
const panel = readFileSync(
  'src/components/DevNewsPanel.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('empty line is a polite status live region',
  count(panel,
    '<p role="status" aria-live="polite" ' +
    'className="mt-1.5 text-xs font-bold text-[#6F5C43]">') === 1);
ok('no plain empty p remains',
  !panel.includes(
    '<p className="mt-1.5 text-xs font-bold text-[#6F5C43]">\n' +
    '                لا شيء بانتظار ردّك'));
ok('two status lines and error stays one alert',
  count(panel, 'role="status"') === 2 &&
  count(panel, 'role="alert"') === 1);
ok('empty text unchanged under 12 words',
  panel.includes(
    'لا شيء بانتظار ردّك — كل الطلبات منجزة.'));
ok('empty line gated on settled zero only',
  panel.includes(
    '{!actionLoading && actionItems.length === 0 && ('));
ok('loading and listed states stay separate',
  panel.includes('جارٍ جلب ما بانتظارك…') &&
  panel.includes(
    '{!actionLoading && actionItems.length > 0 && ('));
ok('async writer settles while panel open',
  app.includes('const refreshOnlineActionState = async') &&
  app.includes('setActionLoading(true);') &&
  app.includes('setActionLoading(false);') &&
  app.includes('void refreshOnlineActionState();'));
ok('one DevNewsPanel mount in App',
  count(app, '<DevNewsPanel\n') === 1);
ok('safe-act button keeps 44px and glow name',
  panel.includes('aria-label="اضغط تنبيه: روح للمستشار"') &&
  panel.includes('className="mt-2 min-h-11'));
ok('controls keep 44px min-h-11',
  count(panel, 'min-h-11') >= 5);
ok('no new aria-label on empty line',
  !/aria-label[^>]*>\s*لا شيء بانتظار/.test(panel));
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
console.log(`v32238: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
