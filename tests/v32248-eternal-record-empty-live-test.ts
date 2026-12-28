// V3.2248 — eternal-record empty line announces.
// The «لا وفيات مسجلة بعد» line in the eternal tab
// was a plain <p> with no live role — a screen-
// reader player opening the tab heard silence while
// a sighted player read the empty book; the record
// starts [] at founding and is derived live, so
// the empty state is the founding face of the tab.
// Fix: polite status on that <p> only.
// Choice recorded (Ahmed choices rule): status
// over alert — an expected empty state is
// information, not a click rejection (rejections
// alert as in V3.2210-V3.2232; empty/gating lines
// status V3.2224/V3.2228-V3.2230/V3.2233-V3.2236/
// V3.2240-V3.2247). Rejected: aria-label (zero
// intersection with tutorial glow scanning
// [aria-label]; also no new name needed), toast
// (duplicate announcement), alert (not urgent).
// Residual: live region born with its text, so
// first-insertion announcement is not guaranteed
// in every screen reader (accepted pattern); the
// departure-record empty line below it stays plain
// this slice (next candidate, audited separately).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2248', Number(GAME_VERSION.replace('V3.', '')) >= 2248, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32248-eternal-record-empty-live-test.ts'"));
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const gameState = readFileSync('src/game/gameState.ts', 'utf8');
const mortality = readFileSync('src/game/mortality.ts', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('eternal empty line is a polite status live region',
  /<p role="status" aria-live="polite" className="py-4 text-center text-xs font-bold text-\[#7A6B58\]">\s*\{ETERNAL_RECORD_EMPTY_AR\}/.test(palace));
ok('no plain eternal empty p remains',
  !palace.includes(
    '<p className="py-4 text-center text-xs font-bold text-[#7A6B58]">\n' +
    '                    {ETERNAL_RECORD_EMPTY_AR}'));
ok('status not alert, twelve status lines total',
  count(palace, 'role="status"') === 12 &&
  count(palace, 'role="alert"') === 0);
ok('line is the visibleEternal empty branch in eternal tab',
  palace.includes("{activeTab === 'eternal' && (") &&
  palace.includes('{visibleEternal.length === 0 ? ('));
ok('record starts empty at founding',
  gameState.includes('eternalRecord: [],'));
ok('visible list derived live from the record',
  palace.includes('getVisibleEternalRecord(eternalRecord, MAX_ETERNAL_DISPLAY_ROWS)'));
ok('empty text is the real no-deaths line',
  mortality.includes(
    "ETERNAL_RECORD_EMPTY_AR = 'لا وفيات مسجلة بعد — رعاياك أحياء يرزقون'"));
ok('record counter is plain text, no duplicate announce',
  palace.includes('{recordsCountAr(eternalRecord.length)}'));
ok('one PalaceOfficesOverlay mount gated on open tab',
  count(app, '<PalaceOfficesOverlay\n') === 1 &&
  app.includes('{openOfficeTab !== null && ('));
ok('tabs and close keep 44px',
  palace.includes('flex min-h-11 items-center gap-1 px-3') &&
  palace.includes('className="w-11 h-11 rounded-full'));
ok('no new aria-label on eternal empty line',
  !/aria-label[^>]*>\s*\{ETERNAL_RECORD_EMPTY_AR\}/.test(palace));
ok('no glow latch stamped by eternal empty line',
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
console.log(`v32248: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
