// V3.2975 — farm field entry: fixture age law healed.
// Age = totalMonths - birthMonth YEARS; the farm60 fixture used
// -age*12, making every worker 300+ and seatless, so no farmer
// ever stood in his field (fieldAllowedWorker=0). Guard reads the
// fixture source and proves a seated farmer takes a working shift.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { getCitizenShift } from '../src/game/schedules';
import { workingCitizenIds } from '../src/game/workerCounts';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2975',
  Number(GAME_VERSION.replace('V3.', '')) >= 2975, GAME_VERSION);
const farm = readFileSync('tests/farm-spacing-vision-test.ts', 'utf8');
ok('farm fixture birthMonth is -age years, not -age*12',
  farm.includes('birthMonth: -age,') && !farm.includes('birthMonth: -age * 12'));
ok('working tending is not statue/moving denominator',
  farm.includes("st !== 'WORKING'"));
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32975-farm-field-entry-test.ts'"));
const registry = readFileSync(
  'docs/team-code-registry/TEAM-CODE-REGISTRY.md', 'utf8');
ok('team code registry archived with links',
  registry.includes('chatgpt.com/c/6b33b705') &&
  registry.includes('traitDecision'));

const s = createFreshGameState(99);
const cubes: Cube[] = s.cubes.map((c) =>
  c.id === 129
    ? { ...c, owner: 'player' as const, themeId: 'wheat_farm' as const,
        secondThemeId: null, builtAt: 1 }
    : c);
const farmer: Citizen = {
  ...s.citizens[0], id: 3, birthMonth: -25, homeCubeId: null,
  spouseId: null, parentIds: null,
  jobCubeId: 129, jobSlot: 0, jobThemeId: 'wheat_farm',
};
ok('seated farmer is a working citizen',
  workingCitizenIds(cubes, [farmer], 0).has(3));
const shift = getCitizenShift(farmer, {
  clock: { secondsOfDay: 9 * 3600, totalGameSeconds: 3600 },
  cubes, totalMonths: 0, population: 1, citizens: [farmer],
});
ok('seated farmer takes a day shift', !!shift && shift.template !== 'SCHOOL',
  JSON.stringify(shift));
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
