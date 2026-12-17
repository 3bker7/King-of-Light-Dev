// V3.758 — emigration self-spouseId is no marriage. An adult whose
// spouseId points at himself is single on the people panel (V3.755)
// and marriageable (V3.754), yet reconcile counted his own id in the
// living set as a living spouse, so a younger true single emigrated
// before him.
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

check('version is V3.758', GAME_VERSION === 'V3.758', GAME_VERSION);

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

// Older self-spouse adult vs younger true single, both unemployed:
// single priority removes the oldest single first.
const selfSpouse = mk({ id: 9001, householdId: 9001, spouseId: 9001, birthMonth: totalMonths - 40 * 12 });
const younger = mk({ id: 9002, householdId: 9002, birthMonth: totalMonths - 25 * 12 });
const rec = shrink([selfSpouse, younger], 1);
check('self spouse emigrates as oldest single',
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

// Control: stale spouse still single (V3.748 law unchanged).
const stale = mk({ id: 9006, householdId: 9006, spouseId: 9998, birthMonth: totalMonths - 40 * 12 });
const younger2 = mk({ id: 9007, householdId: 9007, birthMonth: totalMonths - 25 * 12 });
const rec3 = shrink([stale, younger2], 1);
check('control: stale spouse still emigrates as oldest single',
  rec3.departedCitizens[0]?.id === 9006,
  `departed=${rec3.departedCitizens.map((c: any) => c.id).join(',')}`);

const src = readFileSync(new URL('../src/game/citizens.ts', import.meta.url), 'utf8');
check('emigration spouse check excludes self link',
  /c\.spouseId !== null && c\.spouseId !== c\.id && livingIds\.has\(c\.spouseId\)/.test(src));

console.log(`\n==== V3.758 EMIGRATION SELF SPOUSE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
