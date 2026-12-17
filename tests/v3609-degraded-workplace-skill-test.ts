// V3.609: a worker seated in a degraded (stopped, unpaid upkeep)
// workplace still earned a monthly practice month, though the
// building produces nothing and pays no wage (V3.552 class).
// Skill is earned by a month actually worked — a stopped
// workplace is not work.
import { growSkillsForMonth, practiceMonthsFor } from '../src/game/skills';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.609', parseFloat(GAME_VERSION.slice(1)) >= 3.609, GAME_VERSION);

const worker = (over: Partial<Citizen>): Citizen => ({
  // V3.660: a real registered seat — adult (age 30 at month 6),
  // crown record (no employer), no spouse link.
  id: 1, jobCubeId: 7, jobSlot: 0, jobThemeId: 'farm',
  employerId: null, spouseId: null, birthMonth: -24,
  jobSinceMonth: 0, skills: { farm: 3 }, ...over,
} as Citizen);
const cube = (over: Partial<Cube>): Cube => ({
  id: 7, owner: 'player', themeId: 'farm', secondThemeId: null,
  degraded: false, ...over,
} as Cube);
const ENDED = 5;

// Degraded stopped workplace: no practice.
const stopped = growSkillsForMonth([worker({})], ENDED, [cube({ degraded: true })]);
ok('degraded workplace earns no practice',
  practiceMonthsFor(stopped[0], 'farm') === 3,
  String(practiceMonthsFor(stopped[0], 'farm')));

// Degraded second-slot workplace: no practice.
const stoppedSecond = growSkillsForMonth(
  [worker({ jobSlot: 1 })], ENDED,
  [cube({ themeId: 'garden', secondThemeId: 'farm', degraded: true }) as Cube],
);
ok('degraded second-slot workplace earns no practice',
  practiceMonthsFor(stoppedSecond[0], 'farm') === 3,
  String(practiceMonthsFor(stoppedSecond[0], 'farm')));

// Workplace gone / repurposed: no practice for a job that is not there.
const gone = growSkillsForMonth([worker({})], ENDED, [cube({ themeId: 'garden' })]);
ok('repurposed workplace earns no practice',
  practiceMonthsFor(gone[0], 'farm') === 3,
  String(practiceMonthsFor(gone[0], 'farm')));

// Control: standing workplace still earns the month.
const standing = growSkillsForMonth([worker({})], ENDED, [cube({})]);
ok('standing workplace earns practice',
  practiceMonthsFor(standing[0], 'farm') === 4,
  String(practiceMonthsFor(standing[0], 'farm')));

// Control: standing second-slot workplace still earns.
const standingSecond = growSkillsForMonth(
  [worker({ jobSlot: 1 })], ENDED,
  [cube({ themeId: 'garden', secondThemeId: 'farm' }) as Cube],
);
ok('standing second-slot workplace earns practice',
  practiceMonthsFor(standingSecond[0], 'farm') === 4,
  String(practiceMonthsFor(standingSecond[0], 'farm')));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3609 ok');
