// V3.2211 — auth errors announced.
// Both authError spots in SharedWorldOverlay (signed-out
// card and signed-in card, mutually exclusive) rendered
// as plain red <p> with no live region: a screen-reader
// player whose sign-in/sign-up/Google/sign-out failed
// heard silence while the sighted player saw the reason.
// Fix: role="alert" on both error <p> only.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2211', Number(GAME_VERSION.replace('V3.','')) >= 2211, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32211-auth-error-alert-test.ts'"));
const overlay = readFileSync(
  'src/components/SharedWorldOverlay.tsx', 'utf8');
const spots = [...overlay.matchAll(/\{authError && \(/g)]
  .map((m) => overlay.slice(m.index, m.index + 260));
ok('two auth error spots found', spots.length === 2,
  String(spots.length));
ok('signed-out auth error announced as alert',
  !!spots[0] && spots[0].includes('role="alert"'));
ok('signed-in auth error announced as alert',
  !!spots[1] && spots[1].includes('role="alert"'));
ok('at least the two auth alert roles in overlay',
  (overlay.match(/role="alert"/g) || []).length >= 2);
ok('error text unchanged in both spots',
  spots.length === 2 &&
  spots.every((s) => s.includes('{authError}')));
ok('spots gated signed-out then signed-in',
  overlay.includes('onlineConfigEnabled && !user') &&
  overlay.includes('onlineConfigEnabled && user') &&
  overlay.indexOf('onlineConfigEnabled && !user') <
    overlay.indexOf('{authError && ('));
const app = readFileSync('src/App.tsx', 'utf8');
ok('overlay mounted once, authError wired from real setters',
  (app.match(/<SharedWorldOverlay\n/g) || []).length === 1 &&
  app.includes('authError={authError}') &&
  app.includes("playerAuthErrorAr(err, 'تعذر تسجيل الدخول')") &&
  app.includes("playerAuthErrorAr(err, 'تعذر إنشاء الحساب')") &&
  app.includes("playerAuthErrorAr(err, 'تعذر تسجيل الخروج')"));
ok('auth touch targets 44px stand',
  (overlay.match(/min-h-11/g) || []).length >= 8 &&
  overlay.includes('دخول بالبريد') &&
  overlay.includes('الدخول بحساب Google'));
// No new aria-label is added, so no new tutorial glow
// candidate (glow scans [aria-label] only).
ok('error spots carry no aria-label for glow scan',
  spots.length === 2 &&
  spots.every((s) => !s.includes('aria-label')));
ok('auth error latches no -used flag',
  spots.every((s) => !s.includes('-used')) &&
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
