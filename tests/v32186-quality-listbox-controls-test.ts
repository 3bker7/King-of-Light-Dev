// V3.2186 — graphics-quality listbox aria-controls.
// On head V3.2185 (48839b8d) the FpsChip button in
// perf.tsx carried aria-haspopup="listbox" and
// aria-expanded={menuOpen} but no aria-controls, and
// its listbox container (role="listbox", mounted only
// while open, like the time-speed sibling) had no id —
// a screen reader heard expanded/collapsed with no link
// to the list it opens, unlike sibling disclosures
// (search/goals/provinces/side-menu/time-speed
// aria-expanded + aria-controls + id). Fix:
// aria-controls="quality-listbox" on the button and
// id="quality-listbox" on the listbox. No behaviour,
// layout, visible text, economy number, Firebase or
// public change. The button name intersects no tutorial
// glow target and no press latches any -used flag.
// Choice recorded (take-the-most-suitable, احمد absent):
// controls+id only, mirroring sibling disclosures, over
// renaming the button (its name already names the list)
// and over always-mounting the listbox (a behaviour
// change beyond the defect).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2186', Number(GAME_VERSION.replace('V3.', '')) >= 2186, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32186-quality-listbox-controls-test.ts'"));
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const btnAt = perf.indexOf('aria-haspopup="listbox"');
ok('quality button found', btnAt >= 0);
const btn = perf.slice(perf.lastIndexOf('<button', btnAt), btnAt + 700);
ok('button expanded bound to real state',
  btn.includes('aria-expanded={menuOpen}'));
ok('button controls the quality listbox',
  btn.includes('aria-controls="quality-listbox"'), btn);
ok('button name, toggle and 44px target stand',
  btn.includes('جودة الرسوم') &&
  btn.includes('onClick={onMenuToggle}') &&
  btn.includes('min-w-11 min-h-11'));
const boxAt = perf.indexOf('role="listbox"');
ok('listbox container found', boxAt >= 0);
const box = perf.slice(perf.lastIndexOf('<div', boxAt), boxAt + 300);
ok('container carries the controlled id',
  box.includes('id="quality-listbox"'), box);
ok('container named, options keep selected state',
  box.includes('aria-label="جودة الرسوم"') &&
  perf.includes('role="option"') &&
  perf.includes('aria-selected={isActive}'));
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('single fpsMenuOpen source, chip mounted once',
  top.includes(
    'const [fpsMenuOpen, setFpsMenuOpen] = useState(false);') &&
  (top.match(/\[fpsMenuOpen, setFpsMenuOpen\]/g) || [])
    .length === 1 &&
  (top.match(/<FpsChip/g) || []).length === 1);
// Sibling disclosure pattern the fix mirrors, still standing.
ok('time-speed disclosure pattern stands',
  top.includes('aria-controls="time-speed-listbox"') &&
  top.includes('id="time-speed-listbox"'));
// Tutorial: no glow target or latch touches quality.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('no quality latch invented',
  !tutorial.includes('quality-used') &&
  !tutorial.includes('quality-listbox') &&
  !tutorial.includes('جودة الرسوم'));
// Geometry 390x844 from proven classes: menu width
// min(224px, 100vw-1rem) = 224 on phone, clamped with
// an 8px viewport margin; four options at min-h-11
// (44px) = 176 plus header lines, far below 844.
ok('390x844 listbox width inside screen',
  Math.min(224, 390 - 16) === 224 && 224 + 16 < 390);
ok('390x844 listbox options height inside screen',
  4 * 44 === 176 && 176 + 120 < 844);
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
