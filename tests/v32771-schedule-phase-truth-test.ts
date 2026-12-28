// V3.2771 — work schedule phase truth locked (dev only).
// Housing/work sim 2025-12-25: schedule read as text only.
// Inspection: phase drives peopleAgents destination, but
// schedules-test fixture set totalGameSeconds=0, pinning every
// sample to 08:00 under the one-clock invariant, so 8 phase
// checks failed and proved nothing. Fixture healed to derive
// totalGameSeconds from the sampled minute; this guard locks
// phase at sampled hours and schedule line agreement.
// Public V0.08 untouched; Ahmed device proof owed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import {
  formatCitizenScheduleLineAr, getCitizenShift, getSchedulePhase,
} from '../src/game/schedules';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2771',
  Number(GAME_VERSION.replace('V3.', '')) >= 2771, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32771-schedule-phase-truth-test.ts'"));
ok('schedules fixture derives totalGameSeconds',
  !readFileSync('tests/schedules-test.ts', 'utf8')
    .includes('totalGameSeconds: 0'));

const raw = createFreshGameState(1000000);
const base = {
  ...raw,
  cubes: raw.cubes.map((c) => c.id === 118
    ? { ...c, themeId: 'bakery' as const } : c),
};
const atMinute = (minute: number) => ({
  ...base,
  clock: {
    secondsOfDay: minute * 60,
    totalGameSeconds: ((minute * 60 - 8 * 3600) + 86400) % 86400,
  },
});
const baker = {
  ...base.citizens[0], id: 201, birthMonth: base.totalMonths - 30,
  jobCubeId: 118, jobThemeId: 'bakery' as const,
};
const shift = getCitizenShift(baker, base);
ok('baker has EARLY shift', shift?.template === 'EARLY', JSON.stringify(shift));
ok('04:00 sleep', getSchedulePhase(baker, atMinute(240)) === 'sleep');
ok('12:00 working', getSchedulePhase(baker, atMinute(720)) === 'working');
ok('23:00 sleep', getSchedulePhase(baker, atMinute(1380)) === 'sleep');
if (shift) {
  ok('commute before shift start',
    getSchedulePhase(baker, atMinute(shift.startMinute - 15)) === 'commute',
    `start=${shift.startMinute}`);
  ok('evening after shift end',
    getSchedulePhase(baker, atMinute(shift.endMinute + 30)) === 'evening',
    `end=${shift.endMinute}`);
}
const line = formatCitizenScheduleLineAr(baker, atMinute(720));
ok('schedule line names workplace and range',
  line.includes('عمله في') && /\d/.test(line), line);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
