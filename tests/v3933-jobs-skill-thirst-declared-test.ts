// V3.933 — jobs skill/promotion/rejection + kingdom-level thirst.
// Execution: practice skill does not enter the hiring score (equal
// score with 25 practice months vs none), and the jobs face already
// declares skill is no promotion/priority, no guaranteed job date,
// no individual rejection reason — pinned. Thirst is kingdom-level
// (daily draw floor(population/2) through a standing well, no
// per-citizen thirst record) and the food/water face declares it —
// pinned. Face defect fixed: HudDetailsPanel line lists rendered
// linesAr without whitespace-pre-line, so explicit line breaks were
// swallowed and segments assembled into visual lines over the
// under-12-words law (thirst line included).
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  jobsSkillUnemploymentView, scoreCitizenForTheme,
} from '../src/game/laborOffice';
import { foodWaterStockView } from '../src/game/needs';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
const wordCount = (line: string) =>
  line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok(Number(GAME_VERSION.split('.')[1]) >= 933, 'version at least V3.933', GAME_VERSION);

const T = Date.UTC(2026, 11, 18, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));

// Execution 1: practice skill gives no hiring priority.
const base = fresh.citizens[0];
const noSkill = { ...base, jobCubeId: null, employerId: null, cvFiled: true, cvFiledMonth: fresh.totalMonths, skills: {} };
const skilled = { ...noSkill, skills: { farm: 25 } };
const scoreNone = scoreCitizenForTheme(noSkill, 'farm', fresh.totalMonths);
const scoreSkilled = scoreCitizenForTheme(skilled, 'farm', fresh.totalMonths);
ok(scoreNone === scoreSkilled,
  'practice skill does not change hiring score',
  { scoreNone, scoreSkilled });

// Face 1: jobs view declares the three limits, rendered in offices.
const jobs = jobsSkillUnemploymentView(
  fresh.citizens, fresh.cubes, fresh.population, fresh.totalMonths);
for (const line of [
  'المهارة تسرّع الإنتاج؛ مش ترقية ولا أولوية تعيين.',
  'مفيش معاد مضمون لشغل.',
  'مفيش سبب رفض فردي مسجل.',
]) {
  ok(jobs.linesAr.includes(line), `jobs face declares: ${line}`, jobs.linesAr);
}
ok(jobs.linesAr.every((l) => wordCount(l) < 12),
  'every jobs line under 12 words',
  jobs.linesAr.filter((l) => wordCount(l) >= 12));
const offices = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok(offices.includes('jobsView.linesAr.map'),
  'jobs lines rendered in palace offices');

// Execution 2: thirst kingdom-level, draw floor(population/2).
const wellCube = fresh.cubes.find((c: any) => c.themeId === 'well');
const cubesWithWell = wellCube ? fresh.cubes : fresh.cubes.map(
  (c: any, i: number) => (i === 0
    ? { ...c, themeId: 'well', owner: 'player', degraded: false }
    : c));
const fw = foodWaterStockView({ ...fresh, cubes: cubesWithWell });
ok(fw.dailyWaterUnits === Math.floor(fresh.population / 2),
  'daily drinking draw is floor(population/2)',
  { daily: fw.dailyWaterUnits, population: fresh.population });
ok(fresh.citizens.every((c: any) => !('thirst' in c)),
  'no per-citizen thirst record on citizens');

// Face 2: food/water view declares kingdom-level thirst; every
// explicit segment under 12 words.
const thirstLine = fw.linesAr.find((l) => l.includes('العطش على مستوى المملكة'));
ok(Boolean(thirstLine), 'food/water face declares kingdom-level thirst', fw.linesAr);
ok(Boolean(thirstLine?.includes('مفيش سجل عطش لكل مواطن لوحده')),
  'food/water face declares no per-citizen thirst record', thirstLine);
const longSegments = fw.linesAr.flatMap((l) => l.split('\n'))
  .filter((s) => wordCount(s) >= 12);
ok(longSegments.length === 0,
  'every food/water segment under 12 words', longSegments);

// Face defect: HudDetailsPanel lists must preserve line breaks.
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
const listItems = panel.match(/<li[^>]*className="[^"]*leading-snug[^"]*"/g) ?? [];
ok(listItems.length >= 6, 'panel line lists found', listItems.length);
ok(listItems.every((li) => li.includes('whitespace-pre-line')),
  'every panel line list preserves line breaks', listItems);

if (failures > 0) {
  console.error(`v3933: ${failures} failure(s)`);
  process.exit(1);
}
console.log('v3933: all ok');
