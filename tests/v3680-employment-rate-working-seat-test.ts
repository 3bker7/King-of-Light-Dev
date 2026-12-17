// V3.680: the one employment source counted a registered seat in
// a degraded stopped workplace as employed — unemployed and
// employmentRate claimed a stopped holder (no work, no wage) as
// working, so the civil registry, population dashboard, advisor,
// kingdom stars and the satisfaction weakest-basic cap all
// disagreed with the labor office (V3.679) and satisfaction panel
// (V3.678). Working seats only, V3.611 law.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import {
  computeEmploymentCounts,
  workingCitizenIds,
} from '../src/game/workerCounts';
import {
  civilRegistryView,
  kingdomStars,
  populationDashboard,
} from '../src/game/hudDetails';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.680', parseFloat(GAME_VERSION.slice(1)) >= 3.68, GAME_VERSION);

const base = createFreshGameState(21);
// Same fixture as v3677-v3679: farm x2 + wheat_farm x2 working,
// mill holder registered in a degraded stopped workplace.
const cubes = base.cubes.map((c) => ({
  ...c, secondThemeId: undefined,
  ...(c.themeId === 'palace' ? { themeId: undefined } : {}),
  ...(c.themeId === 'mill' ? { degraded: true } : {}),
}));
const seated = base.citizens.map((c) => {
  const job = { 1: [117, 'farm'], 2: [117, 'farm'], 5: [140, 'wheat_farm'],
    6: [140, 'wheat_farm'], 7: [128, 'mill'] }[c.id];
  return job
    ? { ...c, jobCubeId: job[0] as number, jobSlot: 0 as const, jobThemeId: job[1] as never, employerId: null }
    : { ...c, jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null };
});

const age = (c: (typeof seated)[number]) =>
  Math.trunc(base.totalMonths) - Math.trunc(c.birthMonth);
const workingAge = seated.filter((c) => age(c) >= 18 && age(c) < 65);
const workingIds = workingCitizenIds(cubes as never, seated, base.totalMonths);
const workingAdults = workingAge.filter((c) => workingIds.has(c.id)).length;
ok('fixture has working adults', workingAdults > 0, String(workingAdults));
ok('stopped holder is working-age, not working',
  age(seated.find((c) => c.id === 7)!) >= 18 &&
  age(seated.find((c) => c.id === 7)!) < 65 && !workingIds.has(7));

const counts = computeEmploymentCounts(cubes as never, seated, base.totalMonths);
ok('registered still names the stopped seat',
  counts.registered === workingIds.size + 1,
  `${counts.registered} vs ${workingIds.size}+1`);
ok('unemployed counts stopped holder as without work',
  counts.unemployed === workingAge.length - workingAdults,
  `${counts.unemployed} vs ${workingAge.length - workingAdults}`);
ok('employment rate is working share',
  Math.abs(counts.employmentRate - workingAdults / workingAge.length) < 1e-9,
  `${counts.employmentRate} vs ${workingAdults / workingAge.length}`);

const state = { ...base, cubes, citizens: seated } as never;
const registry = civilRegistryView(state);
ok('civil registry unemployed matches working truth',
  registry.unemployed === workingAge.length - workingAdults,
  String(registry.unemployed));
const dashboard = populationDashboard(state);
const dashUnemployed = dashboard.stats.find((s) => s.id === 'unemployed')?.value;
ok('population dashboard unemployed matches working truth',
  dashUnemployed === workingAge.length - workingAdults,
  String(dashUnemployed));
const stars = kingdomStars(state);
const economy = stars.aspects.find((a) => a.id === 'economy');
const ratePct = Math.round((workingAdults / workingAge.length) * 100);
ok('kingdom stars employment is working share',
  (economy?.detailAr ?? '').includes(`التشغيل ${ratePct}%`),
  economy?.detailAr);

// Control: mill standing again — its holder really works and counts.
const standingCubes = cubes.map((c) =>
  c.themeId === 'mill' ? { ...c, degraded: false } : c);
const standing = computeEmploymentCounts(
  standingCubes as never, seated, base.totalMonths);
ok('standing mill holder leaves unemployment',
  standing.unemployed === counts.unemployed - 1,
  `${standing.unemployed} vs ${counts.unemployed}-1`);
ok('standing mill holder raises employment rate',
  Math.abs(standing.employmentRate -
    (workingAdults + 1) / workingAge.length) < 1e-9,
  String(standing.employmentRate));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3680 employment rate working seat: all ok');
