// V3.2219 — visitor-publish failure banner announces.
// The visitorPublishFailed banner in App.tsx (~:4944)
// was a plain fixed div with no live role, while the
// sighted owner saw «زيارتك لسه ما اتحدثتش» and a
// screen-reader owner heard silence. The state is real:
// onVisitorPublishState feeds it from the publish gate
// (worldAuth.ts: onFailure -> true, onSuccess -> false,
// maxAttempts 2), so it mounts only after verified
// failure and unmounts on verified success.
// Choice recorded (Ahmed choices rule): role="status"
// over role="alert" — this is an async background
// failure, not the refusal of a press the player just
// made (those pure form errors stay alert, V3.2210-
// V3.2218); a polite status, mirroring PrayerBanner
// and the advice notice, informs without interrupting
// play, and the banner persists until success so the
// announcement is never the only copy. One attribute
// only; no aria-label, so no tutorial glow candidate
// and no -used latch.
// Fix: role="status" aria-live="polite" (mirroring
// PrayerBanner/Toasts) on the failure banner only.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version is V3.2219', GAME_VERSION === 'V3.2219', GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32219-visitor-publish-failed-status-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
const plain =
  '<div dir="rtl" className="fixed top-16 max-sm:portrait:top-[68px] left-1/2 -translate-x-1/2 z-[80] bg-[#7f1d1d] text-white px-[14px] py-2 rounded-[10px] font-bold max-w-[calc(100vw-1rem)] text-center">\n          {SHAPE_PUBLISH_FAILED_AR}';
const live =
  '<div dir="rtl" role="status" aria-live="polite" className="fixed top-16 max-sm:portrait:top-[68px] left-1/2 -translate-x-1/2 z-[80] bg-[#7f1d1d] text-white px-[14px] py-2 rounded-[10px] font-bold max-w-[calc(100vw-1rem)] text-center">\n          {SHAPE_PUBLISH_FAILED_AR}';
const count = (s: string) => app.split(s).length - 1;
ok('failure banner is a live status', count(live) === 1,
  String(count(live)));
ok('no plain failure banner remains', count(plain) === 0);
ok('banner text unchanged',
  (app.match(/\{SHAPE_PUBLISH_FAILED_AR\}/g) || []).length === 1);
ok('banner mounts only on failure state',
  (app.match(/\{visitorPublishFailed && \(/g) || []).length === 1);
ok('state fed by publish-state subscription',
  app.includes(
    'useEffect(() => onVisitorPublishState(setVisitorPublishFailed), []);'));
const worldAuth = readFileSync('src/net/worldAuth.ts', 'utf8');
ok('gate failure sets banner, success clears it',
  worldAuth.includes('onFailure: () => visitorPublishListeners.forEach((cb) => cb(true))') &&
  worldAuth.includes('onSuccess: () => visitorPublishListeners.forEach((cb) => cb(false))'));
ok('failure only after bounded retries',
  worldAuth.includes('maxAttempts: 2'));
const shape = readFileSync('src/net/shapePublish.ts', 'utf8');
ok('failure line under 12 words',
  shape.includes("SHAPE_PUBLISH_FAILED_AR = 'زيارتك لسه ما اتحدثتش'"));
// No new aria-label is added, so no new tutorial glow
// candidate (glow scans [aria-label] only).
ok('banner carries no aria-label for glow scan',
  !/visitorPublishFailed[\s\S]{0,300}aria-label/.test(app));
ok('banner latches no -used flag',
  !/visitorPublishFailed[\s\S]{0,300}-used/.test(app));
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
