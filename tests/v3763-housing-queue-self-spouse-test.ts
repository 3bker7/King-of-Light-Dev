// V3.763 — housing queue reads a living spouse other than
// himself, not raw spouseId. A single applicant whose spouse
// link points at himself is single (V3.753/V3.755), yet the
// reciprocal check passed against himself, so the queue showed
// him married to himself: spouseName = his own name, household
// size 2, and the +20 married priority.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getHousingQueue } from '../src/game/housingOffice';
import type { Citizen } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

check('version is V3.763', GAME_VERSION === 'V3.763', GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 240;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template,
  spouseId: null,
  parentIds: null,
  homeCubeId: null,
  hotelCubeId: null,
  housingRequestMonth: TM - 1,
  jobCubeId: null,
  ...over,
});

const selfSpouse = mk({ id: 701, name: 'أعزب', birthMonth: TM - 30, spouseId: 701, householdId: 701 });
const q1 = getHousingQueue([selfSpouse], TM, fresh.cubes);
check('self spouse link queues as single, size 1, no spouse name',
  q1.length === 1 && q1[0].married === false && q1[0].spouseId === null &&
  q1[0].spouseName === null && q1[0].householdSize === 1,
  JSON.stringify(q1));

const husband = mk({ id: 702, name: 'زوج', birthMonth: TM - 32, spouseId: 703, householdId: 702 });
const wife = mk({ id: 703, name: 'زوجة', gender: 'f', birthMonth: TM - 30, spouseId: 702, householdId: 702 });
const q2 = getHousingQueue([husband, wife], TM, fresh.cubes);
check('control: living married couple still queues married, size 2',
  q2.length === 1 && q2[0].married === true && q2[0].householdSize === 2 &&
  q2[0].spouseName !== null && q2[0].spouseName !== q2[0].applicantName,
  JSON.stringify(q2));

const staleSpouse = mk({ id: 704, name: 'قديم', birthMonth: TM - 30, spouseId: 9998, householdId: 704 });
const q3 = getHousingQueue([staleSpouse], TM, fresh.cubes);
check('control: stale spouse link queues single, size 1',
  q3.length === 1 && q3[0].married === false && q3[0].householdSize === 1,
  JSON.stringify(q3));

const source = readFileSync(new URL('../src/game/housingOffice.ts', import.meta.url), 'utf8');
check('housing queue spouse check excludes self spouse link',
  /spouse\.id !== c\.id/.test(source));

console.log(`\n==== V3.763 HOUSING QUEUE SELF SPOUSE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
