// V3.756 — ambition saving reserve reads no self-marriage.
// A self spouseId counted the adult single (V3.755) and marriageable
// (V3.754), yet spending + citizen card still raised his protected
// reserve as if married, because his own id is in the living set.
import { readFileSync } from 'node:fs';
import { citizenWageAmbitionView } from '../src/game/payroll';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

check('version is V3.756', GAME_VERSION === 'V3.756', GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, id: 91, gender: 'm', birthMonth: fresh.totalMonths - 30,
  spouseId: null, parentIds: null, jobCubeId: null, jobSlot: null,
  jobThemeId: null, employerId: null, homeCubeId: null, householdId: 9001,
  wealth: 1000, memories: [], preferredVenueCubeId: null,
  traits: { ...template.traits, ambition: 'ambitious' },
  attrs: { ...template.attrs, intelligence: 50 },
  ...over,
});
const viewOf = (citizens: Citizen[]) => citizenWageAmbitionView(citizens[0], {
  citizens, cubes: fresh.cubes, privateAds: [], salarySystem: fresh.salarySystem,
  minimumWageGold: fresh.minimumWageGold, wagePressure: fresh.wagePressure,
  totalMonths: fresh.totalMonths,
});

const single = viewOf([mk({})]);
const selfLinked = viewOf([mk({ spouseId: 91 })]);
check('self spouse reserve equals single reserve',
  selfLinked.reserveGold === single.reserveGold,
  `self=${selfLinked.reserveGold} single=${single.reserveGold}`);
check('self spouse card line names single reserve',
  selfLinked.linesAr.some((l) => l.includes(`بيحمي ${single.reserveGold} ذهب`)),
  selfLinked.linesAr.join(' | '));

// Controls: stale link stays single; a living spouse still raises reserve.
const stale = viewOf([mk({ spouseId: 9999 })]);
check('control: stale spouse reserve equals single reserve',
  stale.reserveGold === single.reserveGold,
  `stale=${stale.reserveGold} single=${single.reserveGold}`);
const husband = mk({ spouseId: 92 });
const wife = mk({ id: 92, gender: 'f', spouseId: 91 });
const married = viewOf([husband, wife]);
check('control: living spouse reserve above single',
  married.reserveGold > single.reserveGold,
  `married=${married.reserveGold} single=${single.reserveGold}`);

for (const file of ['payroll.ts', 'spending.ts']) {
  const src = readFileSync(new URL(`../src/game/${file}`, import.meta.url), 'utf8');
  check(`${file} married read excludes self link`,
    /spouseId !== (citizen|c)\.id/.test(src));
}

console.log(`\n==== V3.756 AMBITION RESERVE SELF SPOUSE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
