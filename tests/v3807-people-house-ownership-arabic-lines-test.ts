// V3.807 — People House ownership is Arabic, short lines.
// peopleHouseView joined every owned theme into one visible line
// («يملك: محل، مخزن، مزرعة، …») and fell back to the raw English
// theme key for an unknown theme, against احمد law (2026-12-17):
// no English/technical wording on the player's face, details in
// full under 12 words. Each owned project now stands on its own
// line with its Arabic name; unknown reads «مشروع», never raw.
// No ownership/economy logic change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { peopleHouseView } from '../src/game/houses';
import type { Citizen, Cube, ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const fresh = createFreshGameState(21);
const mkCube = (over: Partial<Cube>): Cube => ({
  ...fresh.cubes[0], themeId: null, secondThemeId: null,
  privateOwnerId: null, privateIntendedTheme: null,
  collateralLoanId: null, residenceRight: null, owner: 'player',
  degraded: false, ...over,
});
const owner: Citizen = {
  ...fresh.citizens[0], id: 901, birthMonth: fresh.totalMonths - 30,
  homeCubeId: null, hotelCubeId: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  spouseId: null,
};
const themes = ['shop', 'warehouse_bldg', 'farm', 'bakery', 'mill', 'theater', 'house', 'mosque', 'clinic'] as ThemeId[];
const cubes = themes.map((themeId, i) =>
  mkCube({ id: 100 + i, themeId, privateOwnerId: 901 }));
cubes.push(mkCube({ id: 200, themeId: 'mystery_theme' as ThemeId, privateOwnerId: 901 }));

const row = peopleHouseView([owner], cubes, {
  query: '', filter: 'all', page: 0, pageSize: 50,
  totalMonths: fresh.totalMonths,
}).rows[0];
const text = row.ownershipAr;
check('ownership line exists', text.includes('يملك'), text);
check('no raw English theme key on the face', !/[A-Za-z]/.test(text), text);
const visual = text.split('\n');
check('each owned project on its own visual line',
  visual.length >= themes.length + 1, text);
check('unknown theme never shown raw',
  visual.some((l) => l.includes('مشروع')) && !text.includes('mystery'), text);
check('each visual line under 12 words',
  visual.every((l) => words(l) < 12),
  visual.map((l) => `${words(l)}:${l}`).join(' | '));
const overlay = readFileSync(
  new URL('../src/components/PalaceOfficesOverlay.tsx', import.meta.url), 'utf8');
check('overlay preserves ownership line breaks',
  /whitespace-pre-line[^>]*>\s*\{row\.ownershipAr\}/.test(overlay));
check('version bumped', GAME_VERSION === 'V3.807', GAME_VERSION);

console.log(`\nv3807: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
