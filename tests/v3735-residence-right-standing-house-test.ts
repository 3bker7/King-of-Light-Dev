// V3.735: a protected residence right with living holders on a
// plot with NO house (old save: last house demolished before
// V3.699 refused it) lingered forever — cubeHasResidenceRight
// read holders only, so the plot stayed unpledgeable at the bank,
// its shares unsellable outside co-heirs, and the shares panel
// named «حق سكن محمي» over a farm/empty plot; the monthly refresh
// kept it because the widow's stale homeCubeId still named the
// plot. The right protects residents of a standing house (either
// slot; degraded keeps residents) — no house, no right.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import {
  cubeHasResidenceRight,
  refreshResidenceRights,
} from '../src/game/assetShares';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.735', parseFloat(GAME_VERSION.slice(1)) >= 3.735, GAME_VERSION);

const TM = 200;
const fresh = createFreshGameState(21);
const template = fresh.citizens[0];
const cubeTemplate = fresh.cubes[0];

const widow: Citizen = {
  ...template, id: 2, gender: 'f', birthMonth: 160, spouseId: null,
  parentIds: null, homeCubeId: 50, hotelCubeId: null, householdId: 7,
};
const minor: Citizen = {
  ...template, id: 4, gender: 'f', birthMonth: TM - 10, spouseId: null,
  parentIds: [1, 2], homeCubeId: 50, hotelCubeId: null, householdId: 7,
};
const citizens = [widow, minor];

const mkCube = (theme: ThemeId | null, second = false, degraded = false): Cube => ({
  ...cubeTemplate, id: 50, owner: 'player', degraded,
  themeId: second ? null : theme,
  secondThemeId: second ? theme : null,
  privateOwnerId: null, residenceRight: {
    deceasedId: 1, widowId: 2, minorIds: [4], sinceMonth: 190,
  },
});

// No house on the plot: no right, and the monthly refresh lapses
// and clears it instead of keeping it on the stale home record.
for (const [name, cube] of [
  ['farm plot', mkCube('farm')],
  ['empty plot', mkCube(null)],
  ['hotel plot', mkCube('hotel')],
] as const) {
  ok(`${name}: no residence right without a house`,
    cubeHasResidenceRight(cube) === false);
  const r = refreshResidenceRights([cube], citizens, TM);
  ok(`${name}: refresh lapses and clears the right`,
    r.lapsedCubeIds.includes(50) && r.cubes[0].residenceRight === null,
    JSON.stringify(r.lapsedCubeIds));
}

// Controls: a standing house (either slot, degraded keeps its
// residents) still carries the right and refresh keeps it.
for (const [name, cube] of [
  ['standing house', mkCube('house')],
  ['second-slot house', mkCube('house', true)],
  ['degraded house', mkCube('house', false, true)],
] as const) {
  ok(`${name}: residence right stands`, cubeHasResidenceRight(cube) === true);
  const r = refreshResidenceRights([cube], citizens, TM);
  ok(`${name}: refresh keeps widow+minor`,
    r.lapsedCubeIds.length === 0 &&
    r.cubes[0].residenceRight?.widowId === 2 &&
    JSON.stringify(r.cubes[0].residenceRight?.minorIds) === '[4]',
    JSON.stringify(r.cubes[0].residenceRight));
}

const src = readFileSync(new URL('../src/game/assetShares.ts', import.meta.url), 'utf8');
ok('right reads standing house', src.includes('V3.735'));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3735 residence-right standing house: all ok');
