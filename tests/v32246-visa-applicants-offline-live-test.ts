// V3.2246 — visa applicants offline line announces.
// The offline-gated line in the travel tab was a
// plain <p> with no live role — worldUser starts
// null, so an offline screen-reader player opening
// the tab heard silence while a sighted player read
// why no visas issue; auth resolving or sign-out
// also swaps the line async with the tab open.
// Fix: polite status on that <p> only.
// Choice recorded (Ahmed choices rule): status
// over alert — an expected gating explanation is
// information, not a click rejection (rejections
// alert as in V3.2210-V3.2232; empty/gating lines
// status V3.2224/V3.2228-V3.2230/V3.2233-V3.2236/
// V3.2240-V3.2245). Rejected: aria-label (zero
// intersection with tutorial glow scanning
// [aria-label]; also no new name needed), toast
// (duplicate announcement), alert (not urgent).
// Residual: live region born with its text, so
// first-insertion announcement is not guaranteed
// in every screen reader (accepted pattern); the
// visa-history empty status (V3.2245) may announce
// beside it — two different facts, not a repeat.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2246', Number(GAME_VERSION.replace('V3.', '')) >= 2246, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32246-visa-applicants-offline-live-test.ts'"));
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('offline line is a polite status live region',
  /<p role="status" aria-live="polite" className="text-xs text-\[#8A7759\]">\s*تُصدر تأشيرات السفر بين الممالك المجاورة عند الاتصال بالعالم المشترك فقط\./.test(palace));
ok('no plain offline p remains',
  !palace.includes(
    '<p className="text-xs text-[#8A7759]">\n' +
    '                    تُصدر تأشيرات السفر'));
ok('status not alert, twelve status lines total',
  count(palace, 'role="status"') === 12 &&
  count(palace, 'role="alert"') === 0);
ok('offline line gated on !isOnlineWorld in travel tab',
  palace.includes("{activeTab === 'travel' && (") &&
  palace.includes('{!isOnlineWorld ? ('));
ok('isOnlineWorld defaults false, offline at founding',
  palace.includes('isOnlineWorld = false,') &&
  app.includes('const [worldUser, setWorldUser] = useState<OnlineWorldUser | null>(null);'));
ok('writer is signed-in session, swaps async',
  app.includes('const isOnlineSession = Boolean(onlineConfigEnabled && worldUser);') &&
  app.includes('isOnlineWorld={isOnlineSession}'));
ok('applicants counter is plain text, no duplicate announce',
  palace.includes('{visaApplicants.length} / 3'));
ok('one PalaceOfficesOverlay mount gated on open tab',
  count(app, '<PalaceOfficesOverlay\n') === 1 &&
  app.includes('{openOfficeTab !== null && ('));
ok('tabs and close keep 44px',
  palace.includes('flex min-h-11 items-center gap-1 px-3') &&
  palace.includes('className="w-11 h-11 rounded-full'));
ok('no new aria-label on offline line',
  !/aria-label[^>]*>\s*تُصدر تأشيرات/.test(palace));
ok('no glow latch stamped by offline line',
  !/role="status"[^>]*-used/.test(palace));
// Geometry 390x844 from proven classes (not live DOM):
// overlay p-3, panel w-full max-w-[520px] inside
// 390-24=366; max-h-[82dvh] = 692 of 844.
ok('390x844 panel width inside screen',
  palace.includes('w-full max-w-[520px] max-h-[82dvh]') &&
  Math.min(390 - 24, 520) <= 390);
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
console.log(`v32246: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
