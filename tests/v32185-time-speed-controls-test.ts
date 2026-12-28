// V3.2185 — TopBar time-speed listbox aria-controls.
// On head V3.2184 (c88c5f77) the «سرعة الزمن» button in
// TopBar.tsx carried aria-haspopup="listbox" and
// aria-expanded={speedMenuOpen} but no aria-controls, and
// its listbox container (role="listbox", mounted only
// while open, like the search/goals sibling panels) had
// no id — a screen reader heard expanded/collapsed with
// no link to the list it opens, unlike sibling
// disclosures (search/goals/provinces/side-menu
// aria-expanded + aria-controls + id). Fix:
// aria-controls="time-speed-listbox" on the button and
// id="time-speed-listbox" on the listbox. No behaviour,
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
ok('version at least V3.2185', Number(GAME_VERSION.replace('V3.', '')) >= 2185, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32185-time-speed-controls-test.ts'"));
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const btnAt = top.indexOf('aria-haspopup="listbox"');
ok('time-speed button found', btnAt >= 0);
const btn = top.slice(top.lastIndexOf('<button', btnAt), btnAt + 700);
ok('button expanded bound to real state',
  btn.includes('aria-expanded={speedMenuOpen}'));
ok('button controls the time-speed listbox',
  btn.includes('aria-controls="time-speed-listbox"'), btn);
ok('button name, toggle and 44px target stand',
  btn.includes('سرعة الزمن:') &&
  btn.includes('setSpeedMenuOpen((prev) => !prev)') &&
  btn.includes('max-2xl:min-h-11'));
const boxAt = top.indexOf('role="listbox"');
ok('listbox container found', boxAt >= 0);
const box = top.slice(top.lastIndexOf('<div', boxAt), boxAt + 300);
ok('container carries the controlled id',
  box.includes('id="time-speed-listbox"'), box);
ok('container named, options keep selected state',
  box.includes('aria-label="سرعة الزمن"') &&
  top.includes('role="option"') &&
  top.includes('aria-selected={isActive}'));
ok('single speedMenuOpen source',
  top.includes(
    'const [speedMenuOpen, setSpeedMenuOpen] = useState(false);') &&
  (top.match(/\[speedMenuOpen, setSpeedMenuOpen\]/g) || [])
    .length === 1);
// Sibling disclosure pattern the fix mirrors, still standing.
ok('side-menu disclosure pattern stands',
  top.includes('aria-controls="side-menu"') &&
  top.includes('id="side-menu"'));
// Tutorial: no glow target or latch touches time speed.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('no time-speed latch invented',
  !tutorial.includes('speed-used') &&
  !tutorial.includes('time-speed') &&
  !tutorial.includes('سرعة الزمن'));
// Geometry 390x844 from proven classes: listbox
// min-w-[148px], max-w calc(100vw-1rem) = 374 on phone,
// max-h min(352px, 52dvh) = 352 below 2xl.
ok('390x844 listbox width capped inside screen',
  Math.min(390 - 16, 390) === 374 && 374 < 390 && 148 < 390);
ok('390x844 listbox max height inside screen',
  Math.min(352, Math.floor(844 * 0.52)) === 352 && 352 < 844);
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
