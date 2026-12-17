// V3.749 — housing dependent child reads a living spouse, not raw
// spouseId. A dependent with a stale spouse link is single on the
// people panel (V3.743), yet the housing queue excluded him from
// his parents' household size and the grant loops left him behind.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getHousingQueue } from '../src/game/housingOffice';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

check('version is V3.749', GAME_VERSION === 'V3.749', GAME_VERSION);

const base: any = createFreshGameState(99);
const totalMonths = base.totalMonths;
const mk = (over: any) => ({
  ...base.citizens[0], spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, hotelCubeId: null, housingRequestMonth: null,
  wealth: 0, ...over,
});

const parent = mk({
  id: 9101, householdId: 9101, housingRequestMonth: totalMonths - 2,
  birthMonth: totalMonths - 40 * 12,
});
const staleChild = mk({
  id: 9102, householdId: 9101, parentIds: [9101, 9101], spouseId: 9998,
  birthMonth: totalMonths - 16 * 12,
});
const q1 = getHousingQueue([parent, staleChild], totalMonths, base.cubes);
check('stale-spouse dependent counted in household',
  q1.length === 1 && q1[0].children === 1 && q1[0].householdSize === 2,
  JSON.stringify(q1.map((i) => [i.children, i.householdSize])));

// Control: a dependent with a living reciprocal spouse is his own
// household — not counted as a child of his parents.
const marriedChild = mk({
  id: 9103, householdId: 9103, parentIds: [9101, 9101], spouseId: 9104,
  birthMonth: totalMonths - 20 * 12,
});
const childSpouse = mk({
  id: 9104, householdId: 9103, spouseId: 9103, gender: 'f',
  birthMonth: totalMonths - 20 * 12,
});
const q2 = getHousingQueue([parent, marriedChild, childSpouse], totalMonths, base.cubes);
check('control: living-spouse dependent not counted',
  q2.length === 1 && q2[0].children === 0 && q2[0].householdSize === 1,
  JSON.stringify(q2.map((i) => [i.children, i.householdSize])));

const src = readFileSync(new URL('../src/game/housingOffice.ts', import.meta.url), 'utf8');
check('housing office does not exclude dependents by raw spouseId',
  !/other\.spouseId (?:===|!==) null/.test(src));

console.log(`\n==== V3.749 HOUSING DEPENDENT LIVING SPOUSE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
