// V3.2765 — search press opens the searched building first
// (dev only). Food/water sim 2026-12-26: «محل تجاري موجود»
// search result opened «سلسلة الخبز — مخزن المباني» — the
// press carried only cubeId, so a second-slot shop landed
// under the first slot's bread-chain card. Fix: themeId
// threads BuildDock -> App -> Inspector; the searched
// slot's card renders first. Public V0.08 untouched;
// Ahmed device proof owed.
import { readFileSync } from 'node:fs';
import { orderedSlotThemes } from '../src/game/searchFocus';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2765',
  Number(GAME_VERSION.replace('V3.', '')) >= 2765, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32765-search-building-focus-test.ts'"));

const cube = { themeId: 'bakery', secondThemeId: 'shop' } as never;
ok('searched second-slot shop comes first',
  JSON.stringify(orderedSlotThemes(cube, 'shop' as never)) ===
    JSON.stringify([{ slot: 1, themeId: 'shop' }, { slot: 0, themeId: 'bakery' }]),
  JSON.stringify(orderedSlotThemes(cube, 'shop' as never)));
ok('no focus keeps natural order',
  JSON.stringify(orderedSlotThemes(cube, null)) ===
    JSON.stringify([{ slot: 0, themeId: 'bakery' }, { slot: 1, themeId: 'shop' }]));
ok('single slot unchanged',
  JSON.stringify(orderedSlotThemes(
    { themeId: 'shop', secondThemeId: null } as never, 'shop' as never)) ===
    JSON.stringify([{ slot: 0, themeId: 'shop' }]));

const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('dock passes themeId for existing building',
  dock.includes("onSearchLand?.(r.cubeId, r.kind === 'existingBuilding' ? r.themeId : undefined)"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('app stores search focus theme',
  app.includes('setSearchFocusTheme(themeId ?? null)'));
ok('app passes focus to inspector',
  app.includes('searchFocusTheme={searchFocusTheme}'));
const insp = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector orders slots by focus',
  insp.includes('orderedSlotThemes(selectedCube, searchFocusTheme)'));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
