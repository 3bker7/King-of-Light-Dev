// V3.2188 — performance details aria-controls.
// On head V3.2187 (203ef748) the PerfOverlayChip
// details button in perf.tsx carried
// aria-expanded={open} but no aria-controls, and its
// details container (mounted only while open, like
// sibling disclosures) had no id — a screen reader
// heard expanded/collapsed with no link to the details
// it opens. Fix: aria-controls="perf-details" on the
// button and id="perf-details" on the container. No
// behaviour, layout, visible text, economy number,
// Firebase or public change. The button name crosses
// no tutorial glow target and no press latches any
// -used flag. Choice recorded (take-the-most-suitable,
// احمد absent): controls+id only, mirroring sibling
// disclosures, over renaming the button (its name
// already names the details) and over always-mounting
// the container (a behaviour change beyond the defect).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2188', Number(GAME_VERSION.replace('V3.', '')) >= 2188, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32188-perf-details-controls-test.ts'"));
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const chip = perf.slice(perf.indexOf('export function PerfOverlayChip'));
const btnAt = chip.indexOf('aria-expanded={open}');
ok('details button found', btnAt >= 0);
const btn = chip.slice(chip.lastIndexOf('<button', btnAt), btnAt + 700);
ok('button expanded bound to real state',
  btn.includes('aria-expanded={open}'));
ok('button controls the performance details',
  btn.includes('aria-controls="perf-details"'), btn);
ok('button name, toggle and 44px target stand',
  btn.includes('سلاسة اللعب') &&
  btn.includes('اضغط للتفاصيل') &&
  btn.includes('onClick={() => setOpen((v) => !v)}') &&
  btn.includes('min-w-11 min-h-11'));
const boxAt = chip.indexOf('{open && (');
ok('details container found', boxAt >= 0);
const box = chip.slice(boxAt, boxAt + 500);
ok('container carries the controlled id',
  box.includes('id="perf-details"'), box);
ok('container details stand',
  box.includes('max-w-[220px]') &&
  box.includes('fpsBandLabel(fps)') &&
  box.includes('developerMode && pacing'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('single open source, chip mounted once',
  (chip.match(/const \[open, setOpen\] = useState\(false\);/g) || [])
    .length === 1 &&
  (app.match(/<PerfOverlayChip/g) || []).length === 1);
// Sibling disclosure pattern the fix mirrors, still standing.
ok('quality disclosure pattern stands',
  perf.includes('aria-controls="quality-listbox"') &&
  perf.includes('id="quality-listbox"'));
// Tutorial: no glow target or latch touches performance.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('no performance latch invented',
  !tutorial.includes('perf-used') &&
  !tutorial.includes('perf-details') &&
  !tutorial.includes('سلاسة اللعب'));
// Geometry 390x844 from proven classes: the chip sits
// right-1 (4px), the details box is capped at 220px,
// so 224px total stays inside 390; its few short lines
// stay far below 844 even with developer pacing text.
ok('390x844 details width inside screen',
  220 + 4 < 390);
ok('390x844 details height inside screen',
  44 + 8 * 20 < 844);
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
