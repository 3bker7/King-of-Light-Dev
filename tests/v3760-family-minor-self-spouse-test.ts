// V3.760 — hydrate family repair reads a living spouse, not a
// self spouseId. A minor whose spouseId is himself is single on
// the people panel (V3.755) and his family card shows no spouse
// (V3.753), yet repair skipped him because his own id is in the
// living set, so he never followed his resident parent home.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { repairHouseholdLinksOnHydrate } from '../src/game/family';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

check('version is V3.760', GAME_VERSION === 'V3.760', GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 100;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, hotelCubeId: null, wealth: 50,
  ...over,
});
const plotId = fresh.cubes[0].id;
const cubes: Cube[] = fresh.cubes.map((c, i) =>
  i === 0
    ? { ...c, owner: 'player' as Cube['owner'], themeId: 'house' as Cube['themeId'], secondThemeId: null, degraded: false }
    : c);

const mother = mk({ id: 401, gender: 'f', birthMonth: TM - 30, householdId: 401, homeCubeId: plotId });
const selfKid = mk({ id: 402, birthMonth: TM - 7, householdId: 999, parentIds: [403, 401], spouseId: 402 });
let out = repairHouseholdLinksOnHydrate([mother, selfKid], TM, cubes);
let k = out.find((c) => c.id === 402)!;
check('self-spouse minor follows resident parent',
  k.householdId === 401 && k.homeCubeId === plotId,
  `hh=${k.householdId} home=${k.homeCubeId}`);

// Control: a minor with a living reciprocal spouse keeps his own
// household — repair does not pull him back to his parents.
const marriedKid = mk({ id: 404, birthMonth: TM - 17, householdId: 404, parentIds: [403, 401], spouseId: 405, homeCubeId: plotId });
const kidSpouse = mk({ id: 405, gender: 'f', birthMonth: TM - 17, householdId: 404, spouseId: 404, homeCubeId: plotId });
out = repairHouseholdLinksOnHydrate([mother, marriedKid, kidSpouse], TM, cubes);
k = out.find((c) => c.id === 404)!;
check('control: living-spouse minor not pulled back', k.householdId === 404, `hh=${k.householdId}`);

// Control: stale-spouse minor still follows (V3.750 path unchanged).
const staleKid = mk({ id: 406, birthMonth: TM - 7, householdId: 999, parentIds: [403, 401], spouseId: 9998 });
out = repairHouseholdLinksOnHydrate([mother, staleKid], TM, cubes);
k = out.find((c) => c.id === 406)!;
check('control: stale-spouse minor follows parent', k.householdId === 401 && k.homeCubeId === plotId);

const src = readFileSync(new URL('../src/game/family.ts', import.meta.url), 'utf8');
check('family repair excludes self spouseId',
  /child\.spouseId !== child\.id/.test(src));

console.log(`\n==== V3.760 FAMILY MINOR SELF SPOUSE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
