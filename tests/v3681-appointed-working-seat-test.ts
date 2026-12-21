// V3.681: «العمال المعيّنون» in the Inspector header and
// «معيّنون فعليًا» + «العاملون حسب المنشأة» in palace offices read
// registered seats — a holder in a degraded stopped workplace (no
// work, no wage) counted as appointed against needed seats that
// already read standing buildings only, disagreeing with the labor
// office (V3.679). Appointed/by-theme read working seats only.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import {
  computeWorkerCounts,
  workingCitizenIds,
} from '../src/game/workerCounts';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.681', parseFloat(GAME_VERSION.slice(1)) >= 3.681, GAME_VERSION);

const base = createFreshGameState(21);
// Same fixture as v3677-v3680: farm x2 + wheat_farm x2 working,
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

const workingIds = workingCitizenIds(cubes as never, seated, base.totalMonths);
const counts = computeWorkerCounts(
  cubes as never, seated, base.population, base.totalMonths);
ok('registered still names the stopped seat',
  counts.registered === workingIds.size + 1,
  `${counts.registered} vs ${workingIds.size}+1`);
ok('appointed working excludes stopped holder',
  (counts as { working?: number }).working === workingIds.size,
  `${(counts as { working?: number }).working} vs ${workingIds.size}`);
const workingByTheme = (counts as {
  workingByTheme?: Array<[string, number]>;
}).workingByTheme ?? [];
ok('working by-theme has no stopped mill',
  !workingByTheme.some(([t]) => t === 'mill'),
  JSON.stringify(workingByTheme));
ok('working by-theme sums to working',
  workingByTheme.reduce((s, [, n]) => s + n, 0) === workingIds.size,
  JSON.stringify(workingByTheme));

// Displays read the working quantity, never registered.
const inspector = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok('inspector header reads working appointed',
  inspector.includes("countedVerbAr(counts.working, 'العامل المعيّن', 'العاملان المعيّنان', 'العمال المعيّنون')"));
const palace = readFileSync(
  new URL('../src/components/PalaceOfficesOverlay.tsx', import.meta.url),
  'utf8');
ok('palace offices read working appointed',
  palace.includes('معيّنون فعليًا {workerCounts.working}'));
ok('palace holders by theme read working',
  palace.includes('workerCounts.workingByTheme'));

// Control: mill standing again — its holder really works and counts.
const standingCubes = cubes.map((c) =>
  c.themeId === 'mill' ? { ...c, degraded: false } : c);
const standing = computeWorkerCounts(
  standingCubes as never, seated, base.population, base.totalMonths);
ok('standing mill holder appointed working',
  (standing as { working?: number }).working === workingIds.size + 1,
  `${(standing as { working?: number }).working} vs ${workingIds.size}+1`);
ok('standing mill in working by-theme',
  ((standing as { workingByTheme?: Array<[string, number]> })
    .workingByTheme ?? []).some(([t, n]) => t === 'mill' && n === 1));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3681 appointed working seat: all ok');
