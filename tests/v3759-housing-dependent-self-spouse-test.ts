// V3.759 — housing dependent self-spouseId is no marriage. A
// dependent whose spouseId points at himself is single on the people
// panel (V3.755) and marriageable (V3.754), yet the housing office
// counted his own id in the living set as a living spouse, excluding
// him from his parents' household size and leaving him behind on a
// house/hotel grant (V3.749 law, self-link case).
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

check('version is V3.759', GAME_VERSION === 'V3.759', GAME_VERSION);

const base: any = createFreshGameState(99);
const totalMonths = base.totalMonths;
const mk = (over: any) => ({
  ...base.citizens[0], spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, hotelCubeId: null, housingRequestMonth: null,
  wealth: 0, ...over,
});

const parent = mk({
  id: 9201, householdId: 9201, housingRequestMonth: totalMonths - 2,
  birthMonth: totalMonths - 40 * 12,
});
const selfChild = mk({
  id: 9202, householdId: 9201, parentIds: [9201, 9201], spouseId: 9202,
  birthMonth: totalMonths - 16 * 12,
});
const q1 = getHousingQueue([parent, selfChild], totalMonths, base.cubes);
check('self-spouse dependent counted in household',
  q1.length === 1 && q1[0].children === 1 && q1[0].householdSize === 2,
  JSON.stringify(q1.map((i) => [i.children, i.householdSize])));

// Control: a dependent with a living reciprocal spouse is his own
// household — not counted as a child of his parents.
const marriedChild = mk({
  id: 9203, householdId: 9203, parentIds: [9201, 9201], spouseId: 9204,
  birthMonth: totalMonths - 20 * 12,
});
const childSpouse = mk({
  id: 9204, householdId: 9203, spouseId: 9203, gender: 'f',
  birthMonth: totalMonths - 20 * 12,
});
const q2 = getHousingQueue([parent, marriedChild, childSpouse], totalMonths, base.cubes);
check('control: living-spouse dependent not counted',
  q2.length === 1 && q2[0].children === 0 && q2[0].householdSize === 1,
  JSON.stringify(q2.map((i) => [i.children, i.householdSize])));

// Control: stale spouse still counted (V3.749 law unchanged).
const staleChild = mk({
  id: 9205, householdId: 9201, parentIds: [9201, 9201], spouseId: 9998,
  birthMonth: totalMonths - 16 * 12,
});
const q3 = getHousingQueue([parent, staleChild], totalMonths, base.cubes);
check('control: stale-spouse dependent still counted',
  q3.length === 1 && q3[0].children === 1 && q3[0].householdSize === 2,
  JSON.stringify(q3.map((i) => [i.children, i.householdSize])));

const src = readFileSync(new URL('../src/game/housingOffice.ts', import.meta.url), 'utf8');
check('housing dependent spouse check excludes self link',
  /c\.spouseId !== null && c\.spouseId !== c\.id && citizens\.some/.test(src));

console.log(`\n==== V3.759 HOUSING DEPENDENT SELF SPOUSE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
