// V3.764 — deceased-family resolver reads self links as no
// link (V3.753 law). A citizen whose spouseId points at himself
// is single, yet the resolver only searched for his deceased
// former spouse when spouseId was null, so a real deceased
// spouse stayed hidden in the registry; a self parent link
// could likewise show the citizen as his own deceased parent,
// and his own eternal record as his deceased spouse.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { resolveDeceasedFamilyForCitizen } from '../src/game/mortality';
import type { Citizen, DeceasedRecord } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

check('version is V3.764', GAME_VERSION === 'V3.764', GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template,
  spouseId: null,
  parentIds: null,
  ...over,
});
const rec = (over: Partial<DeceasedRecord>): DeceasedRecord => ({
  citizenId: 900,
  name: 'متوفى',
  gender: 'm',
  birthMonth: 0,
  deathMonth: 100,
  ageAtDeath: 60,
  cause: 'old_age',
  lastJobThemeId: null,
  homeCubeId: null,
  spouseId: null,
  parentIds: [],
  childrenCount: 0,
  monthsWorked: 0,
  estateAmount: 0,
  wasMarried: false,
  ...over,
} as DeceasedRecord);

const deadWife = rec({ citizenId: 802, name: 'زوجة سابقة', gender: 'f', spouseId: 801, wasMarried: true });
const selfSpouse = mk({ id: 801, name: 'أعزب', spouseId: 801 });
const r1 = resolveDeceasedFamilyForCitizen(
  selfSpouse,
  new Map([[802, deadWife]]),
  [deadWife],
);
check('self spouse link does not hide the deceased former spouse',
  r1.deceasedSpouse?.citizenId === 802,
  JSON.stringify(r1.deceasedSpouse));

const selfParent = mk({ id: 803, name: 'يتيم', parentIds: [803, 804] });
const ownRecord = rec({ citizenId: 803, name: 'يتيم', spouseId: 803 });
const deadFather = rec({ citizenId: 804, name: 'الأب' });
const r2 = resolveDeceasedFamilyForCitizen(
  selfParent,
  new Map([[803, ownRecord], [804, deadFather]]),
  [ownRecord, deadFather],
);
check('self parent link shows no own deceased parent, real father stays',
  r2.deceasedParents.length === 1 && r2.deceasedParents[0].citizenId === 804,
  JSON.stringify(r2.deceasedParents.map((p) => p.citizenId)));
check('own eternal record is not his deceased spouse',
  r2.deceasedSpouse === null,
  JSON.stringify(r2.deceasedSpouse));

const remarried = mk({ id: 805, name: 'متزوج', spouseId: 806 });
const deadFirst = rec({ citizenId: 807, name: 'أولى', gender: 'f', spouseId: 805, wasMarried: true });
const r3 = resolveDeceasedFamilyForCitizen(
  remarried,
  new Map([[807, deadFirst]]),
  [deadFirst],
);
check('control: living spouse still blocks deceased-spouse search',
  r3.deceasedSpouse === null,
  JSON.stringify(r3.deceasedSpouse));

const widower = mk({ id: 808, name: 'أرمل', spouseId: null });
const deadSpouse = rec({ citizenId: 809, name: 'زوجة', gender: 'f', spouseId: 808, wasMarried: true });
const r4 = resolveDeceasedFamilyForCitizen(
  widower,
  new Map([[809, deadSpouse]]),
  [deadSpouse],
);
check('control: plain widower still finds deceased spouse',
  r4.deceasedSpouse?.citizenId === 809,
  JSON.stringify(r4.deceasedSpouse));

const source = readFileSync(new URL('../src/game/mortality.ts', import.meta.url), 'utf8');
check('resolver excludes self links in source',
  /citizen\.spouseId === citizen\.id/.test(source) &&
  /pid === citizen\.id/.test(source));

console.log(`\n==== V3.764 DECEASED FAMILY SELF LINK: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
