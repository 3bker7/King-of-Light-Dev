// V3.235 plain population dashboard / civil registry slice: short
// simple Arabic only, no category or number invented. One population
// number from the civil registry source (citizens.length) in both the
// dashboard total and the registry count; advice and fix buttons stay
// tied to the real cause (homeless -> house, unemployed -> advisor,
// sick -> clinic). No rule or mechanic change.
import { readFileSync } from 'node:fs';
import { populationDashboard } from '../src/game/hudDetails';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };

const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
const logic = readFileSync('src/game/hudDetails.ts', 'utf8');

for (const s of [
  'كل السكان', 'كبار السن', 'المتوفون', 'عزّاب بالغون',
  'افتح شغل جديد ووافق على استثمار المواطنين.',
  'ابنِ بيوت جديدة عشان الناس تسكن.',
  'افتح العيادة الموجودة وتابع العلاج.',
  'ابنِ بيوت الأول.', 'افتح شغل جديد.', 'تابع العيادة.',
  'الناس ساكنة وبتشتغل — حافظ على الأكل والماء والسكن.',
]) ok(logic.includes(s), `plain population text: ${s}`);

for (const s of [
  "countedVerbAr(shown.length, 'اسم الناس', 'اسما الناس', 'أسماء الناس')", 'اضغط أي اسم لفتح بطاقته.',
  'عنده سكن', 'بلا سكن', 'اضغط يوديك لمكانها ←', 'رجوع للوحة السكان',
  'لا مواطنين مسجلين بعد.',
]) ok(panel.includes(s), `plain registry text: ${s}`);

const popSection = logic.slice(logic.indexOf('Population dashboard'));
for (const s of [
  'إجمالي السكان', 'أصحاب المعاشات', 'السجل الأبدي',
  'بالغون بلا زواج', 'مقاعد شغل', 'اضغط للإرشاد',
]) ok(!popSection.includes(s) && !panel.includes(s), `old long text gone: ${s}`);

// One registry source: dashboard total and registry count both read
// citizens.length, never a second population number.
ok(logic.includes("id: 'total', labelAr: 'كل السكان', value: citizens.length"),
  'dashboard total from registry');
ok(panel.includes('{registry.living}</span> مواطن حي'), 'registry count from registry');
ok(!popSection.includes('state.population'), 'no second population source in dashboard');

const citizen = (over: Record<string, unknown>) => ({
  id: 0, name: 'مواطن', birthMonth: 70, jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, householdId: 1, spouseId: null, illness: null, ...over,
});
const state = {
  totalMonths: 100,
  cubes: [
    { id: 5, owner: 'player', themeId: 'farm', secondThemeId: null, privateOwnerId: null },
    { id: 7, owner: 'player', themeId: 'house', secondThemeId: null, privateOwnerId: null },
  ],
  eternalRecord: [{}, {}],
  citizens: [
    citizen({ id: 1, jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm', homeCubeId: 7, spouseId: 9 }),
    citizen({ id: 2, illness: { kind: 'fever' } }),
    citizen({ id: 3, birthMonth: 90, homeCubeId: 7 }),
  ],
} as never;

const { stats, adviceAr } = populationDashboard(state);
const byId = Object.fromEntries(stats.map((s) => [s.id, s]));
ok(byId.total.value === 3, 'total equals registry count');
ok(byId.workers.value === 1 && byId.unemployed.value === 1, 'worker/unemployed real');
ok(byId.children.value === 1 && byId.deceased.value === 2, 'children/deceased real');
ok(byId.homeless.value === 1 && byId.sick.value === 1, 'homeless/sick real');
ok(byId.homeless.fix?.kind === 'cube' && (byId.homeless.fix as { cubeId?: number }).cubeId === 7,
  'homeless fix goes to house');
ok(byId.unemployed.fix?.kind === 'investment', 'unemployed fix goes to citizen investment (V3.423)');
ok(byId.sick.fix?.kind === 'build' && (byId.sick.fix as { themeId?: string }).themeId === 'clinic',
  'sick fix goes to clinic');
ok(adviceAr.includes('بلا سكن'), 'top advice names the real first cause');

const calm = populationDashboard({
  totalMonths: 30 * 12, cubes: [], eternalRecord: [],
  citizens: [citizen({ id: 1, jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm', homeCubeId: 7, spouseId: 9 })],
} as never);
ok(calm.stats.every((s) => !s.fix && !s.adviceAr), 'no fix/advice invented when calm');
ok(calm.adviceAr.startsWith('الناس ساكنة وبتشتغل'), 'calm advice plain');

console.log(`v3235 plain population/registry: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
