// V3.753 — family view never names a citizen his own spouse or
// child. A self spouseId / self parent link is not a family link
// (sanitizer law: no self-marriage, no self-parent), yet the card
// showed the citizen as «الزوج» and «الابن» of himself.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getFamilyView } from '../src/game/family';
import type { Citizen } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

check('version is V3.753', GAME_VERSION === 'V3.753', GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 100;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  ...over,
});

const selfLinked = mk({ id: 601, gender: 'm', birthMonth: TM - 30, householdId: 601, spouseId: 601, parentIds: [601, 601] });
const view = getFamilyView(selfLinked, [selfLinked], [], TM);
check('self spouse link shows no spouse', view.spouse === null, JSON.stringify(view.spouse));
check('self parent link shows no child', view.children.length === 0, JSON.stringify(view.children));
check('self parent link shows no parent', view.parents.length === 0, JSON.stringify(view.parents));

// Control: a real living spouse and child still show.
const husband = mk({ id: 602, gender: 'm', birthMonth: TM - 32, householdId: 602, spouseId: 603 });
const wife = mk({ id: 603, gender: 'f', birthMonth: TM - 30, householdId: 602, spouseId: 602 });
const child = mk({ id: 604, gender: 'm', birthMonth: TM - 7, householdId: 602, parentIds: [602, 603] });
const family = getFamilyView(husband, [husband, wife, child], [], TM);
check('control: real spouse still shows', family.spouse?.citizenId === 603, JSON.stringify(family.spouse));
check('control: real child still shows',
  family.children.length === 1 && family.children[0].citizenId === 604,
  JSON.stringify(family.children));

const src = readFileSync(new URL('../src/game/family.ts', import.meta.url), 'utf8');
check('family view excludes self spouse/child links in source',
  /citizen\.spouseId === citizen\.id/.test(src) && /c\.id !== citizen\.id/.test(src));

console.log(`\n==== V3.753 FAMILY SELF LINK: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
