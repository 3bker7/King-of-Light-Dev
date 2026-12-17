// V3.637: بيت الشعب (people house) read raw job records — a worker
// in a degraded stopped building, a demolished/repurposed seat, or
// a child holder was listed as working with his trade named, and
// the «يعمل» filter kept him while «يبحث عن عمل» hid the stale
// holder. Status and filters must read registered seats in
// standing workplaces only (workerCounts law, V3.611); a degraded
// registered seat is named stopped, a standing crew still works.
import { GAME_VERSION } from '../src/game/updateGuard';
import { peopleHouseView } from '../src/game/houses';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.637', parseFloat(GAME_VERSION.slice(1)) >= 3.637, GAME_VERSION);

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
const view = (citizens: Citizen[], cubes: Cube[], filter: 'all' | 'working' | 'seeking') =>
  peopleHouseView(citizens, cubes, { query: '', filter, page: 0, pageSize: 20, totalMonths: TM });

// Degraded stopped workplace: not working, named stopped, not seeking.
{
  const w = citizen(1, { jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm' });
  const cubes = [cube(5, { degraded: true })];
  const all = view([w], cubes, 'all');
  ok('degraded worker status names stopped work',
    all.rows[0].statusAr.includes('واقف صيانة'), all.rows[0].statusAr);
  ok('degraded worker absent from working filter',
    view([w], cubes, 'working').filteredTotal === 0);
  ok('degraded worker absent from seeking filter',
    view([w], cubes, 'seeking').filteredTotal === 0);
}
// Second slot degraded likewise.
{
  const w = citizen(1, { jobCubeId: 5, jobSlot: 1, jobThemeId: 'farm' });
  const cubes = [cube(5, { themeId: 'house', secondThemeId: 'farm', degraded: true })];
  ok('second-slot degraded absent from working filter',
    view([w], cubes, 'working').filteredTotal === 0);
  ok('second-slot degraded status names stopped work',
    view([w], cubes, 'all').rows[0].statusAr.includes('واقف صيانة'));
}
// Demolished/repurposed seat: stale holder is seeking, not working.
{
  const w = citizen(1, { jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm' });
  const cubes = [cube(5, { themeId: 'house' })];
  ok('repurposed-seat holder absent from working filter',
    view([w], cubes, 'working').filteredTotal === 0);
  ok('repurposed-seat holder present in seeking filter',
    view([w], cubes, 'seeking').filteredTotal === 1);
  ok('repurposed-seat holder status is seeking',
    view([w], cubes, 'all').rows[0].statusAr.includes('يبحث عن عمل'),
    view([w], cubes, 'all').rows[0].statusAr);
}
// Child holder: minor, never working.
{
  const w = citizen(1, { birthMonth: TM - 10, jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm' });
  const cubes = [cube(5)];
  ok('child holder absent from working filter',
    view([w], cubes, 'working').filteredTotal === 0);
  ok('child holder status is minor',
    view([w], cubes, 'all').rows[0].statusAr.includes('قاصر'),
    view([w], cubes, 'all').rows[0].statusAr);
}
// Controls: standing first- and second-slot workers still work.
{
  const a = citizen(1, { jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm' });
  const b = citizen(2, { jobCubeId: 6, jobSlot: 1, jobThemeId: 'farm' });
  const cubes = [cube(5), cube(6, { themeId: 'house', secondThemeId: 'farm' })];
  ok('standing crew incl. second slot in working filter',
    view([a, b], cubes, 'working').filteredTotal === 2);
  ok('standing worker status names his trade',
    !view([a, b], cubes, 'all').rows[0].statusAr.includes('يبحث'),
    view([a, b], cubes, 'all').rows[0].statusAr);
}

if (fails) { console.error(`v3637: ${fails} failure(s)`); process.exit(1); }
console.log('v3637 people-house registered work: all ok');
