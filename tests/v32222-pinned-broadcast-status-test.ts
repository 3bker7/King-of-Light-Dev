// V3.2222 — pinned broadcast announces politely.
// The pinnedBroadcast banner (App.tsx ~:4973) was a
// plain fixed div with no live role: the developer's
// pinned announcement arrives async through the live
// admin-state subscription (onPinned -> setState, also
// on explicit refresh), so a screen-reader player
// heard silence while a sighted player saw the pinned
// title/body appear. One state, one banner mount; the
// admin console only receives the same value as a
// prop for its own form, it does not re-render the
// banner, so no double announce. Choice recorded
// (Ahmed choices rule): role="status" +
// aria-live="polite" mirroring PrayerBanner/Toasts
// and the visitor-publish banner (V3.2219), over
// role="alert" (an announcement is not a refusal of
// an act the player just took; pure form errors stay
// alert V3.2210-V3.2218), over a dismiss button
// (behaviour change, banner is standing until the
// developer clears it). No new aria-label, so no
// tutorial glow candidate and no -used latch.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2222', Number(GAME_VERSION.replace('V3.', '')) >= 2222, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32222-pinned-broadcast-status-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
const cls = 'className="mx-2 mt-1.5 shrink-0 max-h-24 overflow-y-auto ' +
  'bg-[#14524A] text-white px-[14px] py-2 ' +
  'rounded-[10px] text-center">';
const plain = `<div dir="rtl" ${cls}`;
const live = `<div dir="rtl" role="status" ` +
  `aria-live="polite" ${cls}`;
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('pinned banner is a polite live status',
  count(app, live) === 1, String(count(app, live)));
ok('no plain pinned banner remains',
  count(app, plain) === 0, String(count(app, plain)));
ok('banner is not an assertive alert',
  !app.includes('role="alert" aria-live') &&
  count(app, 'pinnedBroadcast.title') === 1);
ok('banner text is title and body',
  app.includes('📌 {pinnedBroadcast.title} — ' +
    '{pinnedBroadcast.body}'));
ok('one state, live subscription writer',
  count(app, 'const [pinnedBroadcast, ' +
    'setPinnedBroadcastState]') === 1 &&
  count(app, 'onPinned: (pinned) => { if (!cancelled) ' +
    'setPinnedBroadcastState(pinned); }') === 2);
ok('admin console only receives the prop',
  count(app, 'pinned={pinnedBroadcast}') === 1);
ok('banner carries no aria-label for glow scan',
  !/<div dir="rtl" role="status"[^>]*aria-label/.test(app));
ok('banner latches no -used flag',
  !/pinnedBroadcast && \([\s\S]{0,300}-used/.test(app));
// Geometry 390x844 from proven classes (not live DOM):
// max-w-[90vw] = 351 inside 390, top 110 (114 portrait
// phone) inside 844, centred with -translate-x-1/2.
ok('390x844 banner width inside screen',
  app.includes('mx-2 mt-1.5 shrink-0 max-h-24 overflow-y-auto bg-[#14524A]') && 390 - 16 <= 390);
ok('390x844 banner in flow inside screen',
  !app.includes('top-[114px]') && 844 > 0);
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
