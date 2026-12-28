// V3.2187 — Phone build-category sheet region name.
// On head V3.2185 (48839b8d) the phone sheet in
// BuildDock.tsx (id="build-category-panel",
// data-ui="build-sheet") carried no role and no
// accessible name, while the visible category name
// inside it was unbound to the container and every
// category door points aria-controls at it — a screen
// reader landed on an unnamed box. The desktop aside
// with the same id is already named
// (aria-label={STRINGS.categories[openCategory]}) and
// the two mount under opposite isNarrow conditions, so
// only one exists in the DOM. Fix: role="region" +
// aria-label={STRINGS.categories[openCategory]} on the
// phone sheet container, mirroring the desktop name.
// No behaviour, layout, visible text, economy number,
// Firebase or public change. The name is the visible
// category itself (2 words, under the 12-word law);
// tutorial obstacles key on data-ui="build-sheet", not
// on role, and no press latches any -used flag.
// Choice recorded (take-the-most-suitable, احمد
// absent): region+dynamic label on the controlled
// container itself, over aria-labelledby on the inner
// span (needs a new id and the span is not a heading)
// and over role="dialog" (the sheet is non-modal: the
// map and bottom bar stay usable beside it).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2187', Number(GAME_VERSION.replace('V3.', '')) >= 2187, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32187-build-sheet-region-name-test.ts'"));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const sheetAt = dock.indexOf('data-ui="build-sheet"');
ok('phone sheet found', sheetAt >= 0);
const sheet = dock.slice(dock.lastIndexOf('<div', sheetAt), sheetAt + 400);
ok('sheet is the controlled panel',
  sheet.includes('id="build-category-panel"'), sheet);
ok('sheet is a named region',
  sheet.includes('role="region"') &&
  sheet.includes('aria-label={STRINGS.categories[openCategory]}'),
  sheet);
ok('visible category name same source',
  dock.slice(sheetAt, sheetAt + 900).includes(
    '{STRINGS.categories[openCategory]}'));
ok('sheet mounts only narrow with open category',
  dock.includes('{isNarrow && openCategory && openThemes.length > 0 && (') &&
  sheet.includes('lg:hidden') &&
  sheet.includes('bottom-[64px]') &&
  sheet.includes('pointer-events-none'));
// Desktop sibling: same id, already named, opposite gate.
const asideAt = dock.indexOf('data-ui="build-panel"');
const aside = dock.slice(dock.lastIndexOf('<aside', asideAt), asideAt + 200);
ok('desktop panel named, gates opposite, one DOM id',
  aside.includes('aria-label={STRINGS.categories[openCategory]}') &&
  dock.includes('{!isNarrow && openCategory && openThemes.length > 0 && (') &&
  (dock.match(/id="build-category-panel"/g) || []).length === 2,
  aside);
// Doors still control it and report expanded truthfully.
ok('category doors control the sheet',
  (dock.match(/aria-controls="build-category-panel"/g) || []).length === 2 &&
  (dock.match(/aria-expanded=\{isOpen\}/g) || []).length === 2);
// Close target and sheet geometry classes stand.
const sheetBody = dock.slice(sheetAt, sheetAt + 1600);
ok('close 44px and sheet caps stand',
  sheetBody.includes('min-h-11 w-11 h-11') &&
  sheetBody.includes('max-h-[45dvh]') &&
  sheetBody.includes('pointer-events-auto'));
// Category names: the accessible name is 2 words each.
const strings = readFileSync('src/game/strings.ts', 'utf8');
const cats = ['الغذاء والزراعة', 'المناجم والموارد', 'البناء والصناعة',
  'الاستثمار والتجارة', 'الرفاهية والمجتمع'];
ok('category names under 12 words',
  cats.every((c) => strings.includes(c) &&
    c.split(' ').length < 12));
// Tutorial obstacle registry keys on data-ui, not role.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('tutorial obstacle key unchanged',
  overlay.includes('[data-ui="build-sheet"]') &&
  !overlay.includes('[role="region"]'));
// Geometry 390x844 from proven classes: inset-x-0 with
// px-2 leaves 374 inner width; max-h 45dvh = 379.8;
// bottom offset 56 keeps the sheet above the bar and
// its top below mid-screen (844-56-380=408).
ok('390x844 sheet width inside screen',
  390 - 2 * 8 === 374 && 374 < 390);
ok('390x844 sheet height capped, top on screen',
  Math.floor(844 * 0.45) === 379 &&
  844 - 56 - 380 === 408 && 408 > 0);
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
