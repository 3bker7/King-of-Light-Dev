// V3.748 — emigration priority reads a living spouse, not raw spouseId.
// An adult with a stale spouse link is single on the people panel
// (V3.743) and marriageable (V3.746), yet reconcile treated him as
// married, so a younger true single emigrated before him.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { reconcileCitizens } from '../src/game/citizens';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

check('version is V3.748', GAME_VERSION === 'V3.748', GAME_VERSION);

const base: any = createFreshGameState(99);
const totalMonths = base.totalMonths;
const mk = (over: any) => ({
  ...base.citizens[0], spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, wealth: 0, ...over,
});
const shrink = (citizens: any[], population: number) => reconcileCitizens({
  citizens, nextCitizenId: 9999, population, totalMonths,
  citizenWealth: 0, policeRecords: [], workingIds: new Set(),
} as any);

// Older stale-spouse adult vs younger true single, both unemployed:
// single priority removes the oldest single first.
const stale = mk({ id: 9001, householdId: 9001, spouseId: 9998, birthMonth: totalMonths - 40 * 12 });
const younger = mk({ id: 9002, householdId: 9002, birthMonth: totalMonths - 25 * 12 });
const rec = shrink([stale, younger], 1);
check('stale spouse emigrates as oldest single',
  rec.departedCitizens[0]?.id === 9001,
  `departed=${rec.departedCitizens.map((c: any) => c.id).join(',')}`);

// Control: a living married couple stays protected; the younger
// true single leaves instead.
const husband = mk({ id: 9003, householdId: 9003, spouseId: 9004, birthMonth: totalMonths - 40 * 12 });
const wife = mk({ id: 9004, householdId: 9003, spouseId: 9003, gender: 'f', birthMonth: totalMonths - 38 * 12 });
const single = mk({ id: 9005, householdId: 9005, birthMonth: totalMonths - 25 * 12 });
const rec2 = shrink([husband, wife, single], 2);
check('control: living married couple protected, single leaves',
  rec2.departedCitizens[0]?.id === 9005,
  `departed=${rec2.departedCitizens.map((c: any) => c.id).join(',')}`);

const src = readFileSync(new URL('../src/game/citizens.ts', import.meta.url), 'utf8');
check('emigration priorities do not read raw spouseId',
  !/ageYears\(c, totalMonths\) >= 14 &&\s+c\.spouseId (?:===|!==) null/.test(src));

console.log(`\n==== V3.748 EMIGRATION LIVING SPOUSE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
