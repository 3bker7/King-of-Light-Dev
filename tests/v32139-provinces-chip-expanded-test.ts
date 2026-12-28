// V3.2140 — Provinces chip door:
// The «الولايات» chip toggles
// the provinces panel with no
// aria-expanded and no
// aria-controls, and the panel
// section has no id — a screen
// reader heard the name but never
// whether the panel is open;
// isOpen only rotated the arrow.
// The name stays literally
// «الولايات»: it is the fixed
// tutorial glow target
// (provinces step), so
// attributes only, no rename.
// isOpen is App-owned single
// source (provincesOpen), the
// same value that renders the
// panel, so aria-expanded={isOpen}
// cannot lie. Mirror of the
// goals/search/category doors
// (V3.2138/V3.2137/V3.2136):
// expanded + controls.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.', '')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32139-provinces-chip-expanded-test.ts'"));
const prov = readFileSync(
  'src/components/ProvincePanel.tsx', 'utf8');
// The chip door block, found by its
// real toggle press + name.
const at = prov.indexOf('aria-label="الولايات"');
const door = at >= 0
  ? prov.slice(Math.max(0, at - 80), at + 320) : '';
ok('provinces chip door found',
  at >= 0 &&
  prov.indexOf('aria-label="الولايات"', at + 1) === -1 &&
  door.includes('onClick={onToggle}'),
  door);
ok('aria-expanded bound to real open state',
  door.includes('aria-expanded={isOpen}'), door);
ok('aria-controls names its panel',
  door.includes('aria-controls="province-panel"') &&
  (prov.match(/id="province-panel"/g) || []).length === 1 &&
  prov.includes('data-ui="province-panel"'),
  door);
ok('door name stays the glow target itself',
  door.includes('aria-label="الولايات"') &&
  prov.includes('<span>الولايات</span>'),
  door);
// Disclosure, not a toggle button:
// goals/search/category-door
// precedent, no aria-pressed.
ok('no aria-pressed on provinces chip',
  !door.includes('aria-pressed'), door);
ok('touch target preserved',
  door.includes('min-h-11'), door);
// One honest state: App owns
// provincesOpen, panel renders on
// the same isOpen the chip exposes.
const app = readFileSync('src/App.tsx', 'utf8');
ok('provincesOpen single source renders panel',
  app.includes('const [provincesOpen, setProvincesOpen]') &&
  app.includes('isOpen={provincesOpen}') &&
  prov.includes('if (!isOpen) return null;'));
// Tutorial caution: the name is the
// fixed glow target, unchanged
// literally above; opening latches
// provinces-opened in App, and no
// generic press finishes
// provinces-used (real province
// fly while open only).
ok('provinces-opened latch unchanged',
  app.includes("[provincesOpen, 'provinces-opened']"));
const tut: any = await import('../src/game/tutorial');
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
ok('tutorial target is the door name',
  tutSrc.includes("targetAr: 'الولايات'"));
ok('no generic press finishes provinces-used',
  tut.tutorialUsePressCounts('provinces-used', 'الولايات') === false);
ok('real province fly finishes provinces-used',
  tut.tutorialProvinceCounts(7, [3, 7]) === true &&
  tut.tutorialProvinceCounts(9, [3, 7]) === false &&
  tut.tutorialProvinceCounts(7, []) === false);
// Card placement 390x844 zero overlap:
// chip sits in the top chip row.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 12, y: 12, w: 220, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 0, y: 0, w: 390, h: 64 }], target });
ok('390x844 zero overlap card chip ring',
  overlap(spot, target) === 0, JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
