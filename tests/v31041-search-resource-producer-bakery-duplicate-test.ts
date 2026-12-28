// V3.1041 — Instinct confirmed two search defects live:
// (1) every resource result promised «يفتح منتجه», but the
// press only arms building the producer (wood -> forest build
// mode) and resources with no producer building (fish) promised
// a producer that does not exist and the press did nothing.
// (2) searching «مخبز» returned the same bakery twice when both
// slots held it (themeId + secondThemeId, same cube+theme).
// Fix: hint by producer existence, dedupe existing buildings
// by cubeId+themeId. No economy numbers, no Firebase.
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { MATERIAL_PRODUCER_THEME } from '../src/game/constants';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

check('boot stamp is V3.1041', Number(GAME_VERSION.replace('V3.','')) >= 1041, GAME_VERSION);

// Resource hints by producer existence, executed over all resources.
const wood = searchEverything('خشب', 12).find((r) => r.kind === 'resource');
check('wood hint says opens building its source',
  wood?.hintAr === 'مورد — يفتح بناء مصدره', JSON.stringify(wood));
const fish = searchEverything('سمك', 12).find((r) => r.kind === 'resource');
check('fish has no producer building in map', !MATERIAL_PRODUCER_THEME.fish);
check('fish hint declares no producer building, no promise',
  fish?.hintAr === 'مورد — يفتح المخزون', JSON.stringify(fish));
let allOk = true; const bad: string[] = [];
for (const [id, name] of Object.entries(STRINGS.resources)) {
  const r = searchEverything(name, 30).find(
    (x) => x.kind === 'resource' && x.resource === id);
  const want = MATERIAL_PRODUCER_THEME[id as keyof typeof MATERIAL_PRODUCER_THEME]
    ? 'مورد — يفتح بناء مصدره' : 'مورد — يفتح المخزون';
  if (!r || r.hintAr !== want || words(r.hintAr) >= 12) { allOk = false; bad.push(`${id}:${r?.hintAr}`); }
}
check('every resource hint matches producer existence, under 12 words', allOk, bad.join(' | '));

// Duplicate bakery: both slots same theme on one cube -> one result.
const dupCubes = [
  { id: 7, row: 7, col: 9, owner: 'player', themeId: 'bakery', secondThemeId: 'bakery' },
];
const dup = searchEverything('مخبز', 12, { cubes: dupCubes });
const dupExisting = dup.filter((r) => r.kind === 'existingBuilding');
check('same bakery in both slots returns one existing result',
  dupExisting.length === 1 && dupExisting[0].cubeId === 7, JSON.stringify(dup));
const keys = dup.map(searchResultKey);
check('search result keys unique', new Set(keys).size === keys.length, keys.join(','));

// Different bakeries both show; second-slot-only reachable; existing first.
const cubes = [
  { id: 7, row: 2, col: 3, owner: 'player', themeId: 'bakery', secondThemeId: 'bakery' },
  { id: 8, row: 4, col: 5, owner: 'player', themeId: 'house', secondThemeId: 'bakery' },
  { id: 9, row: 0, col: 0, owner: 'player', themeId: null, secondThemeId: null },
];
const results = searchEverything('مخبز', 12, { cubes });
const existing = results.filter((r) => r.kind === 'existingBuilding');
check('two different bakeries both appear once each',
  existing.length === 2 && existing.some((r) => r.cubeId === 7) &&
    existing.some((r) => r.cubeId === 8), JSON.stringify(results));
check('existing bakery before build-new option',
  results[0]?.kind === 'existingBuilding' &&
    results.findIndex((r) => r.kind === 'building') >
      results.findIndex((r) => r.kind === 'existingBuilding'),
  JSON.stringify(results.map((r) => r.kind)));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
