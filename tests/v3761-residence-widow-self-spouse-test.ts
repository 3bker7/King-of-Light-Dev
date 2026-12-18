// V3.761 — protected residence lapse reads a living spouse other
// than herself, not raw spouseId. A widow whose spouse link points
// at herself is single (V3.753/V3.755), yet refresh treated her own
// id in the living set as remarriage and stripped her home right.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { refreshResidenceRights } from '../src/game/assetShares';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

check('version is V3.761', GAME_VERSION === 'V3.761', GAME_VERSION);

const fresh = createFreshGameState(99);
const cubeTemplate = fresh.cubes[0];
const citizenTemplate = fresh.citizens[0];
const home: Cube = {
  ...cubeTemplate,
  id: 700,
  owner: 'player',
  themeId: 'house',
  secondThemeId: null,
  residenceRight: { deceasedId: 900, widowId: 501, minorIds: [] },
};
const mk = (over: Partial<Citizen>): Citizen => ({
  ...citizenTemplate,
  homeCubeId: home.id,
  spouseId: null,
  parentIds: null,
  ...over,
});

const selfWidow = mk({ id: 501, gender: 'f', spouseId: 501 });
const kept = refreshResidenceRights([home], [selfWidow], 240);
check('self spouse link is not remarriage; widow right stands',
  kept.cubes[0].residenceRight?.widowId === 501 && kept.lapsedCubeIds.length === 0,
  JSON.stringify(kept));

const newHusband = mk({ id: 502, gender: 'm', spouseId: 501 });
const remarriedWidow = mk({ id: 501, gender: 'f', spouseId: 502 });
const lapsed = refreshResidenceRights([home], [remarriedWidow, newHusband], 240);
check('control: living new spouse still lapses widow right',
  lapsed.cubes[0].residenceRight === null && lapsed.lapsedCubeIds.includes(home.id),
  JSON.stringify(lapsed));

const staleWidow = mk({ id: 501, gender: 'f', spouseId: 9998 });
const stale = refreshResidenceRights([home], [staleWidow], 240);
check('control: stale spouse link keeps widow right (V3.752)',
  stale.cubes[0].residenceRight?.widowId === 501);

const source = readFileSync(new URL('../src/game/assetShares.ts', import.meta.url), 'utf8');
check('residence lapse excludes self spouse link',
  /w\.spouseId !== w\.id/.test(source));

console.log(`\n==== V3.761 RESIDENCE WIDOW SELF SPOUSE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
