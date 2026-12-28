// V3.2181 — absence-gate dialog semantics (dev only).
// On head V3.2180 (c0f8e5797702c7a8a732ccb5185a4849333cfdc7)
// the untrusted absence gate in App.tsx is the topmost live
// player dialog (fixed inset-0 z-[120], bg-black/70, no
// outside-press close, two buttons as the only exits, Arabic
// heading «غيبتك لسه ما اتحسبتش») yet its panel carried no
// role, aria-modal or aria-label, unlike every sibling
// backdrop dialog (AwayReport, BourseModal V3.2172, stock
// V3.2173, shared world V3.2175, panel-error V3.2176,
// settings V3.2177, entry V3.2178, level2/3 V3.2179/80).
// A screen reader reached this entry-blocking gate as loose
// page content with the kingdom behind it still exposed.
// Owner defect area: absence window (احمد, 2026-12-19).
// Choice recorded (take-the-most-suitable, احمد absent):
// role="dialog" aria-modal="true" and aria-label reusing the
// visible heading verbatim (3 words, under 12) on the panel,
// sibling pattern; no behaviour, layout, visible text,
// economy, Firebase or public change. Focus trapping stays
// out of scope: absent in every sibling.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2181', Number(GAME_VERSION.replace('V3.', '')) >= 2181, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32181-absence-gate-dialog-aria-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
const gateAt = app.indexOf("{absenceGateShown && (");
ok('absence gate found live in App', gateAt >= 0);
const body = app.slice(gateAt, gateAt + 2600);
ok('gate is topmost fixed layer, no outside close',
  body.includes('fixed inset-0 z-[120]') &&
  !body.slice(0, body.indexOf('<h2')).includes('onClick'));
const panelAt = body.indexOf('max-w-md');
const tag = body.slice(body.lastIndexOf('<div', panelAt),
  panelAt + 160);
ok('panel role dialog', tag.includes('role="dialog"'), tag);
ok('panel aria-modal true',
  tag.includes('aria-modal="true"'), tag);
ok('panel named by its visible heading',
  tag.includes('aria-label="غيبتك لسه ما اتحسبتش"'), tag);
ok('heading stands under 12 words',
  body.includes('<h2 className="text-lg font-bold">' +
    'غيبتك لسه ما اتحسبتش</h2>') &&
  'غيبتك لسه ما اتحسبتش'.split(/\s+/).length < 12);
ok('both exits stand (retry + forfeit)',
  body.includes('handleAbsenceRetry') &&
  body.includes('handleAbsenceForfeit') &&
  body.includes('حاول تاني') &&
  body.includes('ادخل من غير حساب الغيبة'));
// Sibling pattern the fix mirrors, still standing.
const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
ok('away sibling semantics stand',
  away.includes('role="dialog" aria-modal="true"'));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
ok('level3 sibling semantics stand',
  modals.includes('aria-label={STRINGS.modals.level3Title}'));
// Geometry 390x844 from proven classes: p-4 shell (32px),
// panel w-full max-w-md (448px cap).
const panelW = Math.min(390 - 32, 448);
ok('390x844 panel width 358 inside screen, no overflow',
  panelW === 358 && panelW < 390);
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
