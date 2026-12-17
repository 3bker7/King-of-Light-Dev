// V3.284 — a citizen hired at the month boundary must not earn a
// full practice month he never worked.
//
// Defect (ChatGPT review): growSkillsForMonth granted one practice
// month to everyone ENDING the monthly processor holding a job,
// checking only that a job exists. Crown/private matching inside
// that same processor stamps a boundary hire jobSinceMonth =
// nextTotalMonths, so a man seated seconds ago in processing time
// earned the same month as a man who worked the whole month.
//
// Fix pinned here: the processor passes the month that just ended;
// practice is granted only when the current job started in or
// before that month (jobSinceMonth <= monthJustEnded). A boundary
// hire earns his first month after actually working it. Legacy
// citizens with no recorded start (null/undefined, pre-record
// saves) keep earning — their start is unknown, not forged, and
// every new hire is stamped. Level/pace formulas are untouched.
import { readFileSync } from 'node:fs';
import {
  growSkillsForMonth,
  practiceMonthsFor,
  skillLevelForPractice,
} from '../src/game/skills';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  if (c) { pass++; console.log(`ok - ${n}`); }
  else { fail++; console.log(`FAIL - ${n} ${d}`); }
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

const worker = (over: Partial<Citizen>): Citizen => ({
  id: 1, jobCubeId: 7, jobSlot: 0, jobThemeId: 'farm',
  skills: {}, ...over,
} as Citizen);

// Month 5 just ended; the processor is moving to month 6.
const ENDED = 5;

const boundaryHire = worker({ id: 2, jobSinceMonth: ENDED + 1 });
const afterBoundary = growSkillsForMonth([boundaryHire], ENDED);
ok(practiceMonthsFor(afterBoundary[0], 'farm') === 0,
  'boundary hire earns no practice for the month he never worked',
  String(practiceMonthsFor(afterBoundary[0], 'farm')));
ok(afterBoundary[0] === boundaryHire,
  'boundary hire is returned untouched (same object)');

// After working month 6, the same man earns his first month.
const afterWorking = growSkillsForMonth(afterBoundary, ENDED + 1);
ok(practiceMonthsFor(afterWorking[0], 'farm') === 1,
  'the same hire earns one month after actually working it');

const fullMonth = worker({ id: 3, jobSinceMonth: ENDED });
ok(practiceMonthsFor(growSkillsForMonth([fullMonth], ENDED)[0], 'farm') === 1,
  'hired at the start of the ended month: full month credited');

const veteran = worker({ id: 4, jobSinceMonth: 0, skills: { farm: 10 } });
ok(practiceMonthsFor(growSkillsForMonth([veteran], ENDED)[0], 'farm') === 11,
  'veteran keeps accumulating exactly one month');

const legacyNull = worker({ id: 5, jobSinceMonth: null });
ok(practiceMonthsFor(growSkillsForMonth([legacyNull], ENDED)[0], 'farm') === 1,
  'legacy save with no recorded start still earns (not broken)');

const legacyAbsent = worker({ id: 6 });
delete (legacyAbsent as Partial<Citizen>).jobSinceMonth;
ok(practiceMonthsFor(growSkillsForMonth([legacyAbsent], ENDED)[0], 'farm') === 1,
  'absent start field still earns (old save shape)');

const jobless = worker({ id: 7, jobCubeId: null, jobThemeId: null, jobSinceMonth: null });
ok(practiceMonthsFor(growSkillsForMonth([jobless], ENDED)[0], 'farm') === 0,
  'jobless citizen earns nothing');

// A forged future start cannot mint practice either.
const forged = worker({ id: 8, jobSinceMonth: ENDED + 99 });
ok(practiceMonthsFor(growSkillsForMonth([forged], ENDED)[0], 'farm') === 0,
  'future-dated start earns nothing for the ended month');

// Level formula untouched: 4 points per practice month, cap 100.
ok(skillLevelForPractice(1) === 4 && skillLevelForPractice(25) === 100,
  'level formula unchanged (4/month, cap 100)');

// The monthly processor must pass the month that just ended, not
// the incoming month — otherwise boundary hires slip through.
const processor = readFileSync(
  new URL('../src/game/monthlyProcessor.ts', import.meta.url), 'utf8');
ok(processor.includes('growSkillsForMonth(citizens, nextTotalMonths - 1, cubes)'),
  'monthly processor passes monthJustEnded to growSkillsForMonth');

console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
