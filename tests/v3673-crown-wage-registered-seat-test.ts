// V3.673: crown wage crew extraction read the raw job record — a
// child holder, a slotless record (read as slot 0) or a forged
// slot-2 record was seated and PAID a crown wage despite holding
// no registered seat (workerCounts law, V3.611). Crew reads a
// registered adult seat only; standing first/second-slot adults
// still get paid.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getCrownCrewAssignments } from '../src/game/laborOffice';
import { settleDailyWageDay } from '../src/game/wageSettlement';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.673', parseFloat(GAME_VERSION.slice(1)) >= 3.673, GAME_VERSION);

function fixture(kind: string) {
  const s = createFreshGameState(3);
  const tm = s.totalMonths;
  const base = s.cubes.filter((c) => c.owner === 'player')[0];
  const crown: Cube = { ...base, id: 9301, degraded: false,
    privateOwnerId: null, themeId: 'farm',
    secondThemeId: kind === 'second' ? 'farm' : null };
  const holder: Citizen = { ...s.citizens[0], id: 7202, wealth: 0,
    householdId: 721, birthMonth: kind === 'child' ? tm - 10 : tm - 30,
    cvFiled: true, cvFiledMonth: tm - 6, spouseId: null,
    employerId: null, jobCubeId: crown.id,
    jobSlot: (kind === 'slotless' ? null : kind === 'slot2' ? 2 : kind === 'second' ? 1 : 0) as Citizen['jobSlot'],
    jobThemeId: 'farm', jobSinceMonth: tm - 6 };
  return { tm, cubes: [crown], citizens: [holder], holder };
}

for (const kind of ['child', 'slotless', 'slot2']) {
  const f = fixture(kind);
  const { crew } = getCrownCrewAssignments(f.citizens, f.cubes, 10, f.tm);
  ok(`${kind} record not seated for crown wage`, crew.length === 0,
    JSON.stringify(crew.map((m) => m.citizen.id)));
  const r = settleDailyWageDay({
    citizens: f.citizens, cubes: f.cubes, population: 10,
    minimumWageGold: 12, taxPolicy: { mode: 'none', percent: 0 },
    treasury: { gold: 1000, silver: 0 }, palaceGold: 0,
    arrears: { gold: 0, silver: 0 }, dayOfMonth: 1, totalMonths: f.tm,
  });
  ok(`${kind} record paid no crown wage`,
    r.workers === 0 && r.crewDueSilver === 0,
    JSON.stringify({ workers: r.workers, due: r.crewDueSilver }));
}
for (const kind of ['first', 'second']) {
  const f = fixture(kind);
  const { crew } = getCrownCrewAssignments(f.citizens, f.cubes, 10, f.tm);
  ok(`standing ${kind}-slot adult still seated`,
    crew.length === 1 && crew[0].citizen.id === 7202,
    JSON.stringify(crew.map((m) => m.citizen.id)));
  const r = settleDailyWageDay({
    citizens: f.citizens, cubes: f.cubes, population: 10,
    minimumWageGold: 12, taxPolicy: { mode: 'none', percent: 0 },
    treasury: { gold: 1000, silver: 0 }, palaceGold: 0,
    arrears: { gold: 0, silver: 0 }, dayOfMonth: 1, totalMonths: f.tm,
  });
  ok(`standing ${kind}-slot adult still paid`,
    r.workers === 1 && r.crewPaidSilver > 0,
    JSON.stringify({ workers: r.workers, paid: r.crewPaidSilver }));
}

console.log(fails ? `${fails} FAIL` : 'v3673 ok');
process.exit(fails ? 1 : 0);
