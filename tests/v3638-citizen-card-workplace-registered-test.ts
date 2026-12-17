// V3.638: citizen-card workplace section read raw job records — a
// worker in a degraded stopped building, a demolished/repurposed
// seat, or a child holder was shown with profession, workplace and
// employer as if working. The section must read registered seats
// only (workerCounts law, V3.611); a degraded registered seat is
// named stopped, a standing crew still shows.
import { GAME_VERSION } from '../src/game/updateGuard';
import { citizenWorkplaceView } from '../src/game/workplaceNaming';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.638', parseFloat(GAME_VERSION.slice(1)) >= 3.638, GAME_VERSION);

const TM = 100;
const citizen = (id: number, over: Partial<Citizen> = {}): Citizen => ({
  id, name: `مواطن ${id}`, gender: 'm', birthMonth: TM - 30, householdId: id,
  homeCubeId: 1, spouseId: null, parentIds: null, jobCubeId: null,
  jobThemeId: null, wealth: 10,
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  traits: {} as Citizen['traits'], memories: [], opinionOfKing: 0,
  needHistory7: [], preferredVenueCubeId: null, cvFiled: false,
  housingRequestMonth: null, ...over,
});
const cube = (id: number, over: Partial<Cube> = {}): Cube => ({
  id, row: 0, col: id, owner: 'player', themeId: 'farm', secondThemeId: null,
  builtAt: 0, secondBuiltAt: null, progress: 0, secondProgress: 0,
  shortage: null, secondShortage: null, isRocky: false, isVillage: false,
  villageName: null, villageLoyaltyDays: 0, ...over,
});
const view = (c: Citizen, cubes: Cube[], citizens: Citizen[] = [c]) =>
  citizenWorkplaceView(c, cubes, citizens, TM);

// Degraded stopped workplace: section names the stop, never plain work.
{
  const w = citizen(1, { jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm' });
  const v = view(w, [cube(5, { degraded: true })]);
  ok('degraded workplace named stopped', !!v && v.workplaceAr.includes('واقف صيانة'), v?.workplaceAr);
}
// Second slot degraded likewise.
{
  const w = citizen(1, { jobCubeId: 5, jobSlot: 1, jobThemeId: 'farm' });
  const v = view(w, [cube(5, { themeId: 'house', secondThemeId: 'farm', degraded: true })]);
  ok('second-slot degraded named stopped', !!v && v.workplaceAr.includes('واقف صيانة'), v?.workplaceAr);
}
// Repurposed seat: no workplace section at all.
{
  const w = citizen(1, { jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm' });
  ok('repurposed seat has no workplace section', view(w, [cube(5, { themeId: 'house' })]) === null);
}
// Demolished seat: no workplace section.
{
  const w = citizen(1, { jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm' });
  ok('demolished seat has no workplace section', view(w, []) === null);
}
// Child holder: no workplace section.
{
  const w = citizen(1, { birthMonth: TM - 10, jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm' });
  ok('child holder has no workplace section', view(w, [cube(5)]) === null);
}
// Controls: standing first- and second-slot workers still show.
{
  const a = citizen(1, { jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm' });
  const b = citizen(2, { jobCubeId: 6, jobSlot: 1, jobThemeId: 'farm' });
  const cubes = [cube(5), cube(6, { themeId: 'house', secondThemeId: 'farm' })];
  const va = view(a, cubes, [a, b]);
  const vb = view(b, cubes, [a, b]);
  ok('standing worker section shows', !!va && !va.workplaceAr.includes('واقف'), va?.workplaceAr);
  ok('standing second-slot section shows', !!vb && !vb.workplaceAr.includes('واقف'), vb?.workplaceAr);
  ok('standing worker employer is palace', va?.employerAr.includes('القصر') === true, va?.employerAr);
}

if (fails) { console.error(`v3638: ${fails} failure(s)`); process.exit(1); }
console.log('v3638 citizen-card workplace registered: all ok');
