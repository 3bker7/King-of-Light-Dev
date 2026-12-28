// V3.2223 — suspended-kingdom strip announces politely.
// The ownSuspended strip (App.tsx ~:4967) was a plain
// fixed div with no live role: suspension arrives async
// through the live admin-state subscription
// (onSubscription -> setOwnSubscription, cleared on
// sign-out), a standing state, so a screen-reader
// player heard silence while a sighted player saw the
// red strip appear at the bottom. One state, one strip
// mount; the press-refusal path is separate — trying
// to trade/list/buy while suspended sets
// worldPanelError, whose banner already carries
// role="alert" (V3.2220) with different shorter text,
// so no double announce of the same words. Choice
// recorded (Ahmed choices rule): role="status" +
// aria-live="polite" mirroring the visitor-publish
// banner (V3.2219) and pinnedBroadcast (V3.2222), both
// async standing state from the same subscription,
// over role="alert" (standing state is not a refusal
// of an act the player just took; press refusals stay
// alert V3.2210-V3.2221), over a dismiss button
// (behaviour change; strip stands until reactivation).
// No new aria-label, so no tutorial glow candidate and
// no -used latch.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2223', Number(GAME_VERSION.replace('V3.', '')) >= 2223, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32223-own-suspended-status-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
const style = "style={{ position: 'fixed', bottom: 12, " +
  "left: '50%', transform: 'translateX(-50%)', " +
  "zIndex: 80, background: '#7f1d1d', color: '#fff', " +
  "padding: '8px 14px', borderRadius: 10, " +
  "fontWeight: 700, maxWidth: 'calc(100vw - 1rem)', " +
  "textAlign: 'center' }}>";
const plain = `<div dir="rtl" ${style}`;
const live = `<div dir="rtl" role="status" ` +
  `aria-live="polite" ${style}`;
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('suspended strip is a polite live status',
  count(app, live) === 1, String(count(app, live)));
ok('no plain suspended strip remains',
  count(app, plain) === 0, String(count(app, plain)));
ok('strip text unchanged, under 12 words a line',
  app.includes('هذه المملكة مُعلّقة من الإدارة — ' +
    'التداول في سوق اللاعبين متوقف<br />') &&
  app.includes('حتى إعادة التفعيل.'));
ok('press refusal stays its own alert banner',
  count(app, 'role="alert"') === 1 &&
  count(app, "setWorldPanelError('هذه المملكة " +
    "مُعلّقة من الإدارة.');") === 3);
ok('one state, async subscription writer',
  count(app, 'const ownSuspended = ' +
    'ownSubscription?.suspended === true;') === 1 &&
  count(app, 'onSubscription: (sub) => {') === 1 &&
  count(app, 'setOwnSubscription(sub);') === 1 &&
  count(app, 'setOwnSubscription(null);') === 1);
ok('one strip mount only',
  count(app, '{ownSuspended && (') === 1);
ok('strip carries no aria-label for glow scan',
  !/<div dir="rtl" role="status" aria-live="polite" style=\{\{ position: 'fixed', bottom: 12[^>]*aria-label/.test(app));
ok('strip latches no -used flag',
  !/ownSuspended && \([\s\S]{0,400}-used/.test(app));
// Geometry 390x844 from proven inline style (not live
// DOM): maxWidth calc(100vw - 1rem) = 374 inside 390,
// bottom 12 inside 844, centred via left 50% +
// translateX(-50%).
ok('390x844 strip width inside screen',
  app.includes("maxWidth: 'calc(100vw - 1rem)'") &&
  390 - 16 <= 390);
ok('390x844 strip bottom inside screen',
  app.includes("position: 'fixed', bottom: 12") &&
  12 < 844);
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
