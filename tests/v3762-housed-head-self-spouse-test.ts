// V3.762 — housed-household head reads a living spouse other
// than himself, not raw spouseId. A younger adult whose spouse
// link points at himself is single (V3.753/V3.755), yet the
// couple scan paired him with himself, made him sole head, and
// stripped the elder housed member of headship — filing the
// elder into the housing queue from inside his own house.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getHousedHouseholdHeadIds } from '../src/game/aging';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

check('version is V3.762', GAME_VERSION === 'V3.762', GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 240;
const plotId = fresh.cubes[0].id;
const cubes: Cube[] = fresh.cubes.map((c, i) =>
  i === 0
    ? { ...c, owner: 'player' as Cube['owner'], themeId: 'house', secondThemeId: null, degraded: false }
    : c);
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template,
  spouseId: null,
  parentIds: null,
  homeCubeId: plotId,
  hotelCubeId: null,
  householdId: 601,
  ...over,
});

const elder = mk({ id: 601, birthMonth: TM - 60 });
const selfSpouse = mk({ id: 602, birthMonth: TM - 30, spouseId: 602 });
const heads = getHousedHouseholdHeadIds([elder, selfSpouse], TM, cubes);
check('self spouse link is no couple; elder stays housed head',
  heads.has(601) && !heads.has(602),
  JSON.stringify([...heads]));

const husband = mk({ id: 603, birthMonth: TM - 32, spouseId: 604, householdId: 603 });
const wife = mk({ id: 604, gender: 'f', birthMonth: TM - 30, spouseId: 603, householdId: 603 });
const coupleHeads = getHousedHouseholdHeadIds([husband, wife], TM, cubes);
check('control: living married couple still co-heads',
  coupleHeads.has(603) && coupleHeads.has(604),
  JSON.stringify([...coupleHeads]));

const staleSpouse = mk({ id: 605, birthMonth: TM - 30, spouseId: 9998, householdId: 605 });
const staleHeads = getHousedHouseholdHeadIds([staleSpouse], TM, cubes);
check('control: stale spouse link single adult still head',
  staleHeads.has(605),
  JSON.stringify([...staleHeads]));

const source = readFileSync(new URL('../src/game/aging.ts', import.meta.url), 'utf8');
check('housed-head couple scan excludes self spouse link',
  /m\.spouseId === m\.id/.test(source));

console.log(`\n==== V3.762 HOUSED HEAD SELF SPOUSE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
