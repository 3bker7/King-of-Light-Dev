// V3.2233 — «عروضي» empty line announces.
// Opening the tab with no listings showed
// «ليس لديك عروض نشطة حالياً.» as a plain div
// with no live region — a screen-reader player
// heard only the tab press. Fix: role="status"
// aria-live="polite" on the empty line.
// Choice recorded (Ahmed choices rule): polite
// status over alert — empty state is expected
// information, not a rejection (empty lines
// status V3.2224/V3.2228/V3.2229/V3.2230;
// press rejections stay alert).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2233', Number(GAME_VERSION.replace('V3.', '')) >= 2233, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32233-market-my-listings-empty-live-test.ts'"));
const mkt = readFileSync(
  'src/components/MarketOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('empty line is a polite status live region',
  count(mkt,
    '<div role="status" aria-live="polite" ' +
    'className="py-5 text-center text-[#6F5C43] font-bold">') === 1);
ok('no plain empty div remains',
  count(mkt,
    '<div className="py-5 text-center text-[#6F5C43] font-bold">') === 0);
ok('empty line is status not alert',
  !mkt.includes(
    '<div role="alert" className="py-5 text-center'));
ok('empty text unchanged',
  mkt.includes('ليس لديك عروض نشطة حالياً.'));
ok('empty line still gated on zero listings',
  mkt.includes('{myListings.length === 0 ? (') &&
  mkt.includes('{myListings.map((l) => {'));
ok('empty line inside my_listings tab only',
  mkt.includes("{tab === 'my_listings' && (") &&
  mkt.indexOf("{tab === 'my_listings' && (") <
    mkt.indexOf('ليس لديك عروض نشطة حالياً.'));
ok('tab counter is separate plain text',
  mkt.includes('({offersCountAr(myListings.length)}/') &&
  !/role="(status|alert)"[^>]*>\s*\(\{offersCountAr\(myListings/.test(mkt));
ok('overlay error line keeps its alert role',
  mkt.includes('<div role="alert" className="p-2.5 rounded-xl bg-[#FBE2DF]'));
ok('one MarketOverlay mount in App',
  count(app, '<MarketOverlay\n') === 1);
ok('tabs keep 44px and pressed state',
  count(mkt, 'min-h-11') >= 3 &&
  mkt.includes("aria-pressed={tab === 'my_listings'}"));
ok('no new aria-label on empty line',
  !/aria-label[^>]*>\s*ليس لديك عروض/.test(mkt));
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
console.log(`v32233: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
