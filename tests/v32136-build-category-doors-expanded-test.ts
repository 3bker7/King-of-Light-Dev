// V3.2137 — Build category doors:
// The five category doors in both
// layouts (desktop rail, phone bar)
// toggle the open category by colour
// only, with no aria-expanded — a
// screen reader heard the category
// name (locked doors add «تُفتح في
// المستوى 2») but never whether its
// panel is open. Locked doors are
// NOT disabled: pressing one really
// opens its panel with the locked
// cards shown dimmed (V3.252 law),
// so aria-expanded={isOpen} is
// truthful for locked doors too.
// The name stays literally the
// category: it is the tutorial glow
// target (V3.2082), so no rename.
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
    "'tests/v32136-build-category-doors-expanded-test.ts'"));
const dock = readFileSync(
  'src/components/BuildDock.tsx', 'utf8');
// Both door blocks, found by their
// real toggle press.
const press = 'onClick={() => onToggleCategory(isOpen ? null : cat)}';
const at1 = dock.indexOf(press);
const at2 = dock.indexOf(press, at1 + 1);
const doors = [at1, at2].map((at) => at >= 0
  ? dock.slice(Math.max(0, at - 160), at + 1400) : '');
ok('both category doors found',
  at1 >= 0 && at2 > at1 &&
  dock.indexOf(press, at2 + 1) === -1);
ok('aria-expanded bound to real open state',
  doors.every((d) => d.includes('aria-expanded={isOpen}')),
  doors.join('\n---\n'));
ok('aria-controls names its panel',
  doors.every((d) =>
    d.includes('aria-controls="build-category-panel"')) &&
  (dock.match(/id="build-category-panel"/g) || []).length === 2,
  doors.join('\n---\n'));
ok('door name stays the category itself',
  doors.every((d) => d.includes(
    '? `${STRINGS.categories[cat]} — ${STRINGS.buildDock.level2LockedCat}`') &&
    d.includes(': STRINGS.categories[cat]')),
  doors.join('\n---\n'));
ok('locked door is not disabled',
  doors.every((d) => !d.includes('disabled')),
  doors.join('\n---\n'));
ok('lock mark and touch target preserved',
  doors.every((d) => d.includes('<Lock') &&
    d.includes('min-h-11')),
  doors.join('\n---\n'));
// No visible mark added: the open
// panel itself is the visible state
// beside the door (team research).
// Locked really opens: categoryAllLocked
// is every theme locked, and the press
// has no locked branch at all.
ok('locked category still opens its panel',
  dock.includes('CATEGORY_THEMES[cat].every((id) => isThemeLocked(id))') &&
  doors.every((d) => !d.includes('locked ? null')));
// Tutorial caution: the category name
// is the dynamic glow target itself
// (V3.2082 door beat), unchanged
// literally above; opening still
// latches build-opened:<cat> in App,
// and no generic press finishes
// build-used (real choice only).
const app = readFileSync('src/App.tsx', 'utf8');
ok('build-opened category latch unchanged',
  app.includes('`build-opened:${openBuildCategory}`'));
const tut: any = await import('../src/game/tutorial');
ok('no generic press finishes build-used',
  tut.tutorialUsePressCounts('build-used', 'الغذاء والزراعة') === false);
// Card placement 390x844 zero overlap:
// phone door sits in the bottom bar.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 196, y: 786, w: 48, h: 52 };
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
