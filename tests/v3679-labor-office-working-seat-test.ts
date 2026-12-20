// V3.679: the labor-office jobs view counted every registered
// seat, including a seat in a degraded stopped workplace —
// «معيّن» beside standing needed/vacant, crown/private workers,
// «ممارسون حاليًا», «بلا مكان» and «نسبة التشغيل» all claimed a
// stopped holder (no work, no wage) as employed. Working seats
// only, V3.611 law.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { jobsSkillUnemploymentView } from '../src/game/laborOffice';
import { workingCitizenIds } from '../src/game/workerCounts';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.679', parseFloat(GAME_VERSION.slice(1)) >= 3.679, GAME_VERSION);

const base = createFreshGameState(21);
// Same fixture as v3677/v3678: farm x2 + wheat_farm x2 working,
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

const view = jobsSkillUnemploymentView(
  seated as never, cubes as never, seated.length, base.totalMonths);
const line = (re: RegExp) => view.linesAr.find((l) => re.test(l)) ?? '';

ok('appointed counts working seats only',
  line(/معيّن/).includes(`معيّن ${workingIds.size} عاملًا ·`), line(/معيّن/));
ok('crown workers are working seats only',
  view.crownWorkers === workingIds.size && view.privateWorkers === 0,
  `${view.crownWorkers}/${view.privateWorkers} vs ${workingIds.size}/0`);
ok('no-place counts stopped holder as without work',
  line(/بلا مكان/).includes(`بلا مكان: ${workingAge.length - workingAdults}`),
  line(/بلا مكان/));
const rate = Math.round((workingAdults / workingAge.length) * 100);
ok('employment rate is working share',
  line(/نسبة التشغيل/).includes(`نسبة التشغيل ${rate}٪`), line(/نسبة التشغيل/));

// Control: mill standing again — its holder really works and counts.
const standingCubes = cubes.map((c) =>
  c.themeId === 'mill' ? { ...c, degraded: false } : c);
const standing = jobsSkillUnemploymentView(
  seated as never, standingCubes as never, seated.length, base.totalMonths);
ok('standing mill holder counts as appointed',
  (standing.linesAr.find((l) => /معيّن/.test(l)) ?? '')
    .includes(`معيّن ${workingIds.size + 1} عاملًا ·`),
  standing.linesAr.find((l) => /معيّن/.test(l)));
ok('standing mill holder counts as crown worker',
  standing.crownWorkers === workingIds.size + 1, String(standing.crownWorkers));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3679 labor office working seat: all ok');
