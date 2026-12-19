// V3.1014 — Instinct confirmed defect: the Settings «الأداء»
// section showed technical wording on the player's face
// (ms/JS/p95/JSON, one 28-word line). Player face law: no
// technical wording, every block under 12 words. The plain
// speed/quality controls and the measurement export stay;
// diagnostics remain inside the exported file only.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const perf = src('src/components/perf.tsx');
// The Settings section only (before the header chip component).
const section = perf.slice(perf.indexOf('export function PerfSection'),
  perf.indexOf('export function FpsChip'));

check('no ms unit on settings face', !/ms[):]|\}ms|100ms/.test(section));
check('no JS wording on settings face', !section.includes('ذاكرة JS'));
check('no JSON wording on settings face',
  !/[\u0600-\u06FF] JSON|JSON [\u0600-\u06FF]/.test(section));
check('budget technical note not rendered', !section.includes('budget.noteAr'));
check('no p95 wording on settings face', !section.includes('p95'));
check('plain freeze line', section.includes('توقفات طويلة'));
check('plain long-task line', section.includes('مهام طويلة'));
check('plain budget lines',
  section.includes('القياس لسه بيكمل على جهازك') &&
  section.includes('جهازك داخل حد السرعة المقترح') &&
  section.includes('جهازك خارج حد السرعة المقترح'));
check('plain export button', /حفظ قياس الأداء\s*\n/.test(section));
check('plain export messages',
  section.includes('تم حفظ ملف القياس على الجهاز') &&
  section.includes('حُفظ القياس داخل اللعبة'));
check('speed face kept',
  section.includes('سرعة اللعبة') && section.includes('إطارات معروضة فعليًا'));
check('quality control kept',
  section.includes('جودة الرسوم') && section.includes('إظهار الأداء أثناء اللعب'));
check('export function kept', section.includes('buildPerfExport') &&
  section.includes('noor:perf-last-export'));
// Every plain line added stays under the 12-word law.
for (const line of [
  'القياس لسه بيكمل على جهازك.',
  'جهازك داخل حد السرعة المقترح.',
  'جهازك خارج حد السرعة المقترح.',
  'تم حفظ ملف القياس على الجهاز.',
  'حُفظ القياس داخل اللعبة؛ تعذّر تنزيل الملف هنا.',
]) {
  check(`under 12 words: ${line}`, line.split(/\s+/).length < 12);
}
const v = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.1014', v >= 1014, GAME_VERSION);
console.log(`\n==== V3.1014 SETTINGS PERF PLAIN FACE: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
