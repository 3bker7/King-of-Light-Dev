// V3.754 — marriage office: a self spouseId is no marriage.
// The family card already reads a self spouseId as nobody (V3.753,
// sanitizer law: no self-marriage), but the marriage office counted
// the holder married to himself — excluded from the eligible singles
// and refused by canMarry as already_married forever.
import { readFileSync } from 'node:fs';
import {
  canMarry,
  countMarriageEligibleSingles,
  marriageFormationView,
  runMarriageOffice,
} from '../src/game/marriageOffice';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

check('version is V3.754', GAME_VERSION === 'V3.754', GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 15;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, id: 91, birthMonth: TM - 30, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, householdId: 9001, wealth: 100, memories: [],
  cvFiled: true, preferredVenueCubeId: null, ...over,
});

// Groom whose spouseId points at himself.
const groom = mk({ id: 91, gender: 'm', spouseId: 91 });
const bride = mk({ id: 92, gender: 'f', householdId: 9002 });
const pair = [groom, bride];

check('self-spouse groom may marry', canMarry(groom, bride, pair, TM).ok,
  JSON.stringify(canMarry(groom, bride, pair, TM)));
check('self-spouse groom counted eligible single',
  countMarriageEligibleSingles(pair, TM) === 2,
  `${countMarriageEligibleSingles(pair, TM)}`);
const view = marriageFormationView(pair, TM);
check('view counts self-spouse groom single with a possible pair',
  view.singleAdults === 2 && view.possiblePairs === 1,
  `singles=${view.singleAdults} pairs=${view.possiblePairs}`);
const office = runMarriageOffice(pair, TM, []);
check('office marries self-spouse groom', office.marriagesCount === 1,
  `${office.marriagesCount}`);

// Control: a living spouse still blocks.
const marriedGroom = mk({ id: 91, gender: 'm', spouseId: 93 });
const wife = mk({ id: 93, gender: 'f', householdId: 9001, spouseId: 91 });
const trio = [marriedGroom, bride, wife];
check('control: living spouse still blocks canMarry',
  !canMarry(marriedGroom, bride, trio, TM).ok);
check('control: living-spouse groom not eligible single',
  countMarriageEligibleSingles(trio, TM) === 1,
  `${countMarriageEligibleSingles(trio, TM)}`);

// Control: one-sided living claim still blocks the claimed citizen.
const claimant = mk({ id: 94, gender: 'm', householdId: 9003, spouseId: 92 });
const claimed = [mk({ id: 91, gender: 'm' }), bride, claimant];
check('control: living one-sided claim still blocks',
  !canMarry(claimed[0], bride, claimed, TM).ok);

const src = readFileSync(new URL('../src/game/marriageOffice.ts', import.meta.url), 'utf8');
check('source excludes self spouse', /spouseId !== c\.id/.test(src));

console.log(`\n==== V3.754 MARRIAGE SELF SPOUSE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
