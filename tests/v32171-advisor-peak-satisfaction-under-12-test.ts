// V3.2171 — advisor peak-satisfaction line reached 12 words.
// On head V3.2170 (e843742d12c9b5946d299f34c9fb07f06c3e10cc)
// tests/v31059-topbar-fps-advisor-lines-under-12-test.ts
// fails exactly 2 of 10: (1) the monthly advisor line for
// satisfaction >= 90 rendered «رضا الشعب في قمته (95 من
// 100) — مملكتك تجذب القادمين الجدد» = 12 words by plain
// split, breaking احمد's law (2026-12-17) that even full
// details stay under 12 words — owner satisfaction/menu
// defect, proven by execution over 1196 collected advisor
// lines, this the only segment reaching 12; (2) its FPS
// pill check still looked in TopBar.tsx for the old
// isDeveloper literal, while the pill now lives in
// perf.tsx FpsChip (developerMode prop, TopBar passes
// developerMode={isDeveloper}) and already shows the band
// label to the player, raw number developer-only.
// Choice recorded (take-the-most-suitable, احمد absent):
// this proven one-line slice is smaller than the team-
// nominated BankOverlay section-hiding change (four
// sections, wider UI surface), so it goes first and the
// bank candidate stays next. Fix: shorten the peak line
// to «رضا الشعب في قمته (N من 100)، يجذب قادمين جدد»
// (10 words, same meaning, scale still named) and correct
// the v31059 pill expectation to the current FpsChip
// literal. No economy number, Firebase, or public change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2171', Number(GAME_VERSION.replace('V3.', '')) >= 2171, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32171-advisor-peak-satisfaction-under-12-test.ts'"));
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('peak line literal shortened, scale named',
  advisor.includes(
    'رضا الشعب في قمته (${input.satisfaction} من 100)، يجذب قادمين جدد'));
ok('old 12-word peak line gone',
  !advisor.includes('مملكتك تجذب القادمين الجدد'));
ok('peak branch still gated at satisfaction >= 90',
  advisor.includes('input.satisfaction >= 90'));
ok('content line (75-89) unchanged, scale named',
  advisor.includes(
    'الشعب راضٍ (${input.satisfaction} من 100) — ظروف مثالية للنمو والتوسع'));
ok('advisor dedupe regex still matches peak line',
  advisor.includes('/الشعب راضٍ|رضا الشعب في قمته/'));
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
for (const n of [90, 95, 99, 100]) {
  const line = `رضا الشعب في قمته (${n} من 100)، يجذب قادمين جدد`;
  ok(`rendered peak line ${n} under 12 words`, words(line) < 12,
    `${words(line)}w ${line}`);
}
ok('rendered peak line is exactly 10 words',
  words('رضا الشعب في قمته (95 من 100)، يجذب قادمين جدد') === 10);
// FPS pill: current home is perf.tsx FpsChip; player sees
// the band, raw number only for the developer.
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('FpsChip pill raw only for developer, band for player',
  perf.includes(
    "developerMode && typeof fps === 'number' ? fps : fpsBandLabel(fps)"));
ok('TopBar passes isDeveloper as developerMode',
  topBar.includes('developerMode={isDeveloper}'));
ok('FpsChip touch target 44px (min-w-11 min-h-11)',
  perf.includes('min-w-11 min-h-11'));
// The stale test now pins the current pill home, documented.
const v31059 = readFileSync(
  'tests/v31059-topbar-fps-advisor-lines-under-12-test.ts', 'utf8');
ok('v31059 pill expectation corrected, documented V3.2171',
  v31059.includes('V3.2171') &&
  v31059.includes('src/components/perf.tsx') &&
  v31059.includes(
    "developerMode && typeof fps === 'number' ? fps : fpsBandLabel(fps)"));
ok('v31059 no longer expects old TopBar pill literal',
  !v31059.includes(
    "topBar.includes(\"isDeveloper && typeof fps === 'number' ? fps : fpsBandLabel(fps)\")"));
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
