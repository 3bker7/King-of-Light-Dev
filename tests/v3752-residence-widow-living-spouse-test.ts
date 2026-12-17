// V3.752 — protected residence lapse reads a living spouse, not
// raw spouseId. A widow whose stale spouse link points nowhere is
// single (V3.743), yet refresh treated that link as remarriage and
// stripped her protected home right.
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

check('version is V3.752', GAME_VERSION === 'V3.752', GAME_VERSION);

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

const staleWidow = mk({ id: 501, gender: 'f', spouseId: 9998 });
const kept = refreshResidenceRights([home], [staleWidow], 240);
check('stale spouse link is not remarriage; widow right stands',
  kept.cubes[0].residenceRight?.widowId === 501 && kept.lapsedCubeIds.length === 0,
  JSON.stringify(kept));

const newHusband = mk({ id: 502, gender: 'm', spouseId: 501 });
const remarriedWidow = mk({ id: 501, gender: 'f', spouseId: 502 });
const lapsed = refreshResidenceRights([home], [remarriedWidow, newHusband], 240);
check('control: living new spouse still lapses widow right',
  lapsed.cubes[0].residenceRight === null && lapsed.lapsedCubeIds.includes(home.id),
  JSON.stringify(lapsed));

const plainWidow = mk({ id: 501, gender: 'f', spouseId: null });
const plain = refreshResidenceRights([home], [plainWidow], 240);
check('control: unlinked widow right stands',
  plain.cubes[0].residenceRight?.widowId === 501);

const source = readFileSync(new URL('../src/game/assetShares.ts', import.meta.url), 'utf8');
check('residence lapse does not read raw spouseId as remarriage',
  !/w\.spouseId !== null && w\.spouseId !== r\.deceasedId/.test(source));

console.log(`\n==== V3.752 RESIDENCE WIDOW LIVING SPOUSE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
