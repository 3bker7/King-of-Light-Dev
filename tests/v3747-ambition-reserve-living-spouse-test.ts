// V3.747 — ambition saving reserve reads a living spouse, not raw spouseId.
// A stale spouseId counted the adult single (V3.743) and marriageable
// (V3.746), yet spending + citizen card still raised his protected
// reserve as if married.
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

check('version is V3.747', GAME_VERSION === 'V3.747', GAME_VERSION);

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
const stale = viewOf([mk({ spouseId: 9999 })]);
check('stale spouse reserve equals single reserve',
  stale.reserveGold === single.reserveGold,
  `stale=${stale.reserveGold} single=${single.reserveGold}`);
check('stale spouse card line names single reserve',
  stale.linesAr.some((l) => l.includes(`بيحمي ${single.reserveGold} ذهب`)),
  stale.linesAr.join(' | '));

// Control: a living spouse still raises the family reserve.
const husband = mk({ spouseId: 92 });
const wife = mk({ id: 92, gender: 'f', spouseId: 91 });
const married = viewOf([husband, wife]);
check('control: living spouse reserve above single',
  married.reserveGold > single.reserveGold,
  `married=${married.reserveGold} single=${single.reserveGold}`);

for (const file of ['payroll.ts', 'spending.ts']) {
  const src = readFileSync(new URL(`../src/game/${file}`, import.meta.url), 'utf8');
  check(`${file} does not read raw spouseId as married`,
    !/married: (citizen|c)\.spouseId !== null,/.test(src));
}

console.log(`\n==== V3.747 AMBITION RESERVE LIVING SPOUSE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
