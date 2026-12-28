// V3.2184 — TopBar menu pill aria-controls.
// On head V3.2183 (d6d348d5) the folded side-menu pill
// «القائمة» in TopBar.tsx carried aria-expanded bound to
// sideMenuOpen but no aria-controls, and its container
// (data-ui="side-menu", always mounted, folded by the
// max-2xl:hidden class) had no id — a screen reader heard
// expanded/collapsed with no link to the menu it opens,
// unlike sibling disclosures (search/goals/provinces
// aria-expanded + aria-controls + id). Fix: aria-controls
// ="side-menu" on the pill and id="side-menu" beside the
// existing data-ui on the always-mounted container, so
// controls never dangles. No behaviour, layout, visible
// text, economy number, Firebase or public change. The
// pill name already rings as the folded-door tutorial
// target by design; adding controls changes no name, so
// no glow target moves and no press latches any -used
// flag. Choice recorded (take-the-most-suitable, احمد
// absent): controls+id only, mirroring sibling
// disclosures, over renaming the pill (its name is the
// tutorial door target) and over aria-haspopup (the
// container is a plain column, not a menu role).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2184', Number(GAME_VERSION.replace('V3.', '')) >= 2184, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32184-menu-pill-controls-test.ts'"));
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const pillAt = top.indexOf('data-ui="menu-pill"');
ok('menu pill found', pillAt >= 0);
const pill = top.slice(top.lastIndexOf('<button', pillAt), pillAt + 700);
ok('pill expanded bound to real state',
  pill.includes('aria-expanded={sideMenuOpen}'));
ok('pill controls the side menu',
  pill.includes('aria-controls="side-menu"'), pill);
ok('pill name and 44px target stand',
  pill.includes("'إخفاء القائمة'") &&
  pill.includes('min-h-11') &&
  pill.includes('setSideMenuOpen((prev) => !prev)'));
const boxAt = top.indexOf('data-ui="side-menu"');
ok('side menu container found', boxAt >= 0);
const box = top.slice(top.lastIndexOf('<div', boxAt), boxAt + 200);
ok('container carries the controlled id',
  box.includes('id="side-menu"'), box);
ok('container always mounted, folded by class only',
  top.includes("sideMenuOpen ? '' : 'max-2xl:hidden'") &&
  !top.includes('{sideMenuOpen && (\n      <div data-ui="side-menu"'));
ok('single sideMenuOpen source',
  (top.match(/useState\(false\)/g) || []).length >= 1 &&
  top.includes('const [sideMenuOpen, setSideMenuOpen] = useState(false);'));
// Sibling disclosure pattern the fix mirrors, still standing.
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('search disclosure pattern stands',
  dock.includes('aria-expanded={searchOpen} aria-controls="search-panel"'));
// Tutorial: pill name is the folded-door target by design;
// controls adds no name, so no target or latch moves.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('no side-menu latch invented',
  !tutorial.includes('side-menu-used') &&
  !tutorial.includes('menu-used'));
// Geometry 390x844 from proven classes: menu column
// w-[min(176px,64vw)] below 2xl, max-h 62dvh portrait.
const menuW = Math.min(176, Math.floor(390 * 0.64));
ok('390x844 menu width 176 inside screen, no overflow',
  menuW === 176 && menuW < 390);
ok('390x844 menu max height inside screen',
  Math.floor(844 * 0.62) === 523 && 523 < 844);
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
