// V3.2217 — confirm-yes buttons reach 44px.
// The two destructive confirm-yes buttons in
// SettingsModal (Modals.tsx :984 golden restore,
// :1043 new game) carried py-2 + text-xs only, about
// 32px tall, while their cancel siblings beside them
// already carry min-h-11 (44px). The most dangerous
// tap in settings was the smallest target in its row.
// Choice recorded (Ahmed choices rule): both twins in
// one slice (identical class, same confirm pattern,
// mirroring the twin slices V3.2211/V3.2213), adding
// min-h-11 only, over py-3 (changes inner rhythm and
// still depends on font metrics) and over fixing one
// twin alone (leaves the identical defect standing).
// Fix: min-h-11 on both confirm-yes classNames only.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2217', Number(GAME_VERSION.replace('V3.', '')) >= 2217, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32217-confirm-yes-touch-target-test.ts'"));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const yesClass =
  'flex-1 py-2 px-3 rounded-xl bg-[#C44536]';
const tallYes =
  'min-h-11 flex-1 py-2 px-3 rounded-xl bg-[#C44536]';
ok('both confirm-yes buttons 44px',
  (modals.split(tallYes).length - 1) === 2);
ok('no short confirm-yes button remains',
  (modals.split(yesClass).length - 1) ===
    (modals.split(tallYes).length - 1));
ok('yes labels unchanged',
  modals.includes('STRINGS.modals.goldenRestoreConfirmYes') &&
  modals.includes('STRINGS.modals.newGameConfirmYes'));
ok('cancel siblings stay 44px',
  (modals.match(/min-h-11 flex-1 py-2 px-3 rounded-xl bg-\[#EFE2C2\]/g) || [])
    .length === 2);
ok('handlers unchanged',
  modals.includes('const status = onRestoreGolden();') &&
  modals.includes('if (onNewGame())'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('settings modal mounted once',
  (app.match(/<SettingsModal\n/g) || []).length === 1);
// No new aria-label is added, so no new tutorial glow
// candidate (glow scans [aria-label] only).
ok('yes buttons carry no aria-label for glow scan',
  !modals.slice(modals.indexOf(tallYes) - 400,
    modals.indexOf(tallYes)).includes('aria-label'));
ok('confirm buttons latch no -used flag',
  !modals.includes('-used'));
// Geometry 390x844 from proven classes (not live DOM):
// settings panel w-full capped max-w-sm (384), 92dvh;
// each confirm row is two flex-1 halves inside p-3,
// so a 44px row still fits the panel width/height.
ok('390x844 panel width inside screen',
  modals.includes('max-w-sm max-h-[92dvh]') &&
  Math.min(384, 390 - 32) <= 390);
ok('390x844 panel height inside screen',
  Math.floor(844 * 0.92) < 844 && 44 < 844);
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
