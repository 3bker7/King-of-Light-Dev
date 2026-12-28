// V3.2137 — Search doors:
// The two search doors in both
// layouts (desktop rail, phone bar)
// toggle the search panel with no
// aria-expanded and no aria-controls
// — a screen reader heard «بحث في
// كل شيء» but never whether the
// panel is open, and the door class
// is constant so expanded is the
// only state signal at all. The
// name stays literally «بحث في كل
// شيء»: it is the fixed tutorial
// glow target (search-place step),
// so attributes only, no rename.
// searchOpen is App-owned single
// source (V3.446), the same value
// that renders the panel, so
// aria-expanded={searchOpen} cannot
// lie. Mirror of the category doors
// (V3.2136) and crown door in the
// same file: expanded + controls.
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
    "'tests/v32137-search-doors-expanded-test.ts'"));
const dock = readFileSync(
  'src/components/BuildDock.tsx', 'utf8');
// Both door blocks, found by their
// real toggle press.
const press = 'onClick={() => setSearchOpen((v) => !v)}';
const at1 = dock.indexOf(press);
const at2 = dock.indexOf(press, at1 + 1);
const doors = [at1, at2].map((at) => at >= 0
  ? dock.slice(Math.max(0, at - 40), at + 400) : '');
ok('both search doors found',
  at1 >= 0 && at2 > at1 &&
  dock.indexOf(press, at2 + 1) === -1);
ok('aria-expanded bound to real open state',
  doors.every((d) => d.includes('aria-expanded={searchOpen}')),
  doors.join('\n---\n'));
ok('aria-controls names its panel',
  doors.every((d) =>
    d.includes('aria-controls="search-panel"')) &&
  (dock.match(/id="search-panel"/g) || []).length === 1 &&
  dock.includes('data-search-panel="true"'),
  doors.join('\n---\n'));
ok('door name stays the glow target itself',
  doors.every((d) => d.includes('title="بحث في كل شيء"') &&
    d.includes('aria-label="بحث في كل شيء"')),
  doors.join('\n---\n'));
// Disclosure, not a toggle button:
// category-door precedent, no
// aria-pressed on either door.
ok('no aria-pressed on search doors',
  doors.every((d) => !d.includes('aria-pressed')),
  doors.join('\n---\n'));
ok('touch target preserved',
  doors.every((d) => d.includes('min-h-11')),
  doors.join('\n---\n'));
// One honest state: App owns
// search-open, panel renders on the
// same value the doors now expose.
ok('searchOpen single source renders panel',
  dock.includes('const searchOpen = searchOpenProp ?? false;') &&
  dock.includes('{searchOpen && ('));
// Tutorial caution: the name is the
// fixed glow target, unchanged
// literally above; opening latches
// search-opened in App, and no
// generic press finishes search-used
// (a real written word only).
const app = readFileSync('src/App.tsx', 'utf8');
ok('search-opened latch unchanged',
  app.includes("[searchPanelOpen, 'search-opened']"));
const tut: any = await import('../src/game/tutorial');
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
ok('tutorial target is the door name',
  tutSrc.includes("targetAr: 'بحث في كل شيء'"));
ok('no generic press finishes search-used',
  tut.tutorialUsePressCounts('search-used', 'بحث في كل شيء') === false);
ok('real written word finishes search-used',
  tut.tutorialSearchWordCounts('حقل البحث', 'بيت') === true &&
  tut.tutorialSearchWordCounts('حقل البحث', ' ') === false);
// Card placement 390x844 zero overlap:
// phone door sits in the bottom bar.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 56, y: 786, w: 48, h: 52 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 0, y: 780, w: 390, h: 64 }], target });
ok('390x844 zero overlap card door ring',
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
