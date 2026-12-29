// V3.919 — advisor daily limits + marriage conditions declared.
// (1) Stored daily briefings keep last 7 days; a derived-from-records
// report has empty missing/guidance by construction, so its empty
// sections must NOT claim «no shortage remains after review» — they
// were never diagnosed. (2) Marriage cap 3/month + work/two-CV gate
// are declared on the marriage office face. No economy numbers changed.
import { readFileSync } from 'node:fs';
import { deriveDailyBriefingFromRecords } from '../src/game/advisor';
import { MAX_MARRIAGES_PER_MONTH } from '../src/game/marriageOffice';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(Number(GAME_VERSION.replace('V3.', '')) >= 919, `version at least V3.919 (${GAME_VERSION})`);

// Execution: derived report sections are empty by construction.
const derived = deriveDailyBriefingFromRecords({
  day: 3, ledger: [], marketStory: [], playerLevel: 1,
} as never);
ok(derived.missing.length === 0, 'derived: missing empty by construction');
ok(derived.guidance.length === 0, 'derived: guidance empty by construction');

// Face: advisor view declares the 7-day stored limit.
const advisorSrc = readFileSync(new URL('../src/game/advisor.ts', import.meta.url), 'utf8');
ok(advisorSrc.includes('المحفوظ آخر 7 أيام بس.'), 'face: stored last 7 days declared');
ok(advisorSrc.includes('اليوم اللي مش محفوظ بيبان من سجلاته.'),
  'face: unstored day derived from records declared');

// Face: derived empty sections declare not-diagnosed, never green-clean.
const overlay = readFileSync(
  new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
ok(overlay.includes('النقص مش ظاهر في سجلات اليوم المحفوظة.'),
  'face: derived missing section declared not diagnosed');
ok(overlay.includes('التوجيه مش ظاهر في سجلات اليوم المحفوظة.'),
  'face: derived guidance section declared not diagnosed');
ok(overlay.includes('dailyReport.derived'),
  'overlay branches on derived report for empty sections');

// Marriage: cap is 3 and face declares cap + work/two-CV condition.
ok(MAX_MARRIAGES_PER_MONTH === 3, 'marriage cap is 3/month');
const marriageSrc = readFileSync(
  new URL('../src/game/marriageOffice.ts', import.meta.url), 'utf8');
ok(marriageSrc.includes('بحد أقصى ${contractsCountAr(MAX_MARRIAGES_PER_MONTH)}'),
  'face: monthly marriage cap declared');
ok(marriageSrc.includes('وشغل أو سيرتان نشطتان'),
  'face: work or two active CVs declared');
ok(marriageSrc.includes('بلا معاد مضمون'),
  'face: no guaranteed marriage date declared');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3919 advisor derived + marriage limits: all ok');
