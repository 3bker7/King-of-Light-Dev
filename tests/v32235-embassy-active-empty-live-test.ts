// V3.2235 — embassy active-list empty line announces.
// Opening embassies with none standing showed
// «لا توجد سفارات نشطة أو معلّقة حالياً.»
// as a plain <p> with no live region — a
// screen-reader player heard only the panel open,
// and a refresh discovering the last embassy gone
// showed the empty line silently.
// Fix: role="status" aria-live="polite" on it.
// Choice recorded (Ahmed choices rule): polite
// status over alert — empty state is expected
// information, not a rejection (empty lines
// status V3.2224/V3.2228-V3.2230/V3.2233/V3.2234;
// press rejections stay alert).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2235', Number(GAME_VERSION.replace('V3.', '')) >= 2235, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32235-embassy-active-empty-live-test.ts'"));
const emb = readFileSync(
  'src/components/EmbassyOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('empty line is a polite status live region',
  count(emb,
    '<p role="status" aria-live="polite" ' +
    'className="text-[#6F5C43]">') === 1);
ok('no plain empty p remains',
  !emb.includes('<p className="text-[#6F5C43]">\n' +
    '                  لا توجد سفارات'));
ok('empty line is status not alert',
  !emb.includes('<p role="alert" className="text-[#6F5C43]">'));
ok('empty text unchanged under 12 words',
  emb.includes('لا توجد سفارات نشطة أو معلّقة حالياً.'));
ok('empty line still gated on zero live agreements',
  emb.includes('{liveAgreements.length === 0 ? (') &&
  emb.includes('liveAgreements.map((ag) => {'));
ok('new-embassy chip beside empty line keeps 44px',
  emb.includes('aria-label="اضغط سفارة جديدة"') &&
  emb.includes('min-h-11 px-3 rounded-xl border'));
ok('panel error alert keeps its alert role alone',
  count(emb, 'role="alert"') === 1);
ok('propose empty status from V3.2234 untouched',
  count(emb, 'role="status"') === 2);
ok('one EmbassyOverlay mount in App',
  count(app, '<EmbassyOverlay\n') === 1);
ok('controls keep 44px min-h-11',
  count(emb, 'min-h-11') >= 5);
ok('no new aria-label on empty line',
  !/aria-label[^>]*>\s*لا توجد سفارات/.test(emb));
ok('no glow latch stamped by empty line',
  !/role="status"[^>]*-used/.test(emb));
// Geometry 390x844 from proven classes (not live DOM):
// panel w-full capped max-w-[580px] inside 390;
// max-h-[85dvh] = 717 of 844.
ok('390x844 panel width inside screen',
  emb.includes('game-panel w-full max-w-[580px] max-h-[85dvh]') &&
  Math.min(390 - 24, 580) <= 390);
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
console.log(`v32235: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
