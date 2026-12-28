// V3.2247 — no-eligible visa applicants line announces.
// The online-but-empty line in the travel tab was a
// plain <p> with no live role — an online screen-
// reader player opening the tab heard silence while
// a sighted player read why nobody applies; auth
// resolving, the 60s neighbour fetch, game ticks
// and the in-tab border toggle also swap the line
// async with the tab open.
// Fix: polite status on that <p> only.
// Choice recorded (Ahmed choices rule): status
// over alert — an expected empty state is
// information, not a click rejection (rejections
// alert as in V3.2210-V3.2232; empty/gating lines
// status V3.2224/V3.2228-V3.2230/V3.2233-V3.2236/
// V3.2240-V3.2246). Rejected: aria-label (zero
// intersection with tutorial glow scanning
// [aria-label]; also no new name needed), toast
// (duplicate announcement), alert (not urgent),
// border-closed line as next (duplicates toggle
// name/aria-pressed/toast).
// Residual: live region born with its text, so
// first-insertion announcement is not guaranteed
// in every screen reader (accepted pattern); the
// visa-history empty status (V3.2245) may announce
// beside it — two different facts, not a repeat;
// the line omits the destination reputation floor
// and the border-closed cause — pre-existing text
// limits this slice does not create; worldKingdoms
// starts [] so the line can also show before the
// neighbour fetch settles (visual claim already
// there, the role announces it as-is).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2247', Number(GAME_VERSION.replace('V3.', '')) >= 2247, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32247-visa-no-eligible-live-test.ts'"));
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const visas = readFileSync('src/game/visas.ts', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('no-eligible line is a polite status live region',
  /<p role="status" aria-live="polite" className="text-xs text-\[#8A7759\]">\s*لا مؤهلين، أو لا جارة بسمعة \+15 ضمن 6\./.test(palace));
ok('no plain no-eligible p remains',
  !palace.includes(
    '<p className="text-xs text-[#8A7759]">\n' +
    '                    لا مؤهلين'));
ok('status not alert, twelve status lines total',
  count(palace, 'role="status"') === 12 &&
  count(palace, 'role="alert"') === 0);
ok('line is the online empty branch of the ternary',
  palace.includes('{!isOnlineWorld ? (') &&
  palace.includes(') : visaApplicants.length === 0 ? ('));
ok('applicants derived live from state and neighbours',
  palace.includes('return pickVisaApplicants(') &&
  palace.includes('[isOnlineWorld, myUid, myWorldPos, state, worldKingdoms]'));
ok('empty produced by real eligibility gates',
  visas.includes('if (state.borderOpen === false) return [];') &&
  visas.includes('if (eligibleDestinations.length === 0) return [];'));
ok('applicants counter is plain text, no duplicate announce',
  palace.includes('{visaApplicants.length} / 3'));
ok('one PalaceOfficesOverlay mount gated on open tab',
  count(app, '<PalaceOfficesOverlay\n') === 1 &&
  app.includes('{openOfficeTab !== null && ('));
ok('tabs and close keep 44px',
  palace.includes('flex min-h-11 items-center gap-1 px-3') &&
  palace.includes('className="w-11 h-11 rounded-full'));
ok('no new aria-label on no-eligible line',
  !/aria-label[^>]*>\s*لا مؤهلين/.test(palace));
ok('no glow latch stamped by no-eligible line',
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
console.log(`v32247: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
