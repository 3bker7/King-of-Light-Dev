// V3.940 — population + advisor claims verified by execution:
// monthsWorked is always written 0 and no component displays it or
// promises a lifetime work-history record; the advisor is rules-based
// diagnosis/routing and its face declares pressing never builds, pays,
// hires or fixes the cause. Face defect: AdvisorOverlay rendered
// advisor/investment linesAr without whitespace-pre-line, swallowing
// explicit breaks (e.g. first-step reason) past the under-12-words law.
import { readFileSync, readdirSync } from 'node:fs';
import { advisorDiagnosisRouteFixView } from '../src/game/advisor';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// Population: no lifetime work-history promise anywhere on the face.
const mortality = readFileSync('src/game/mortality.ts', 'utf8');
check('deceased monthsWorked always written zero',
  mortality.includes('monthsWorked: 0'));
const components = readdirSync('src/components').filter((f) => f.endsWith('.tsx'));
const displayedIn = components.filter((f) =>
  readFileSync(`src/components/${f}`, 'utf8').includes('monthsWorked'));
check('monthsWorked not displayed in any component',
  displayedIn.length === 0, displayedIn.join(','));
const promiseIn = components.filter((f) => {
  const src = readFileSync(`src/components/${f}`, 'utf8');
  return src.includes('سجل عمل') || src.includes('تاريخ العمل') ||
    src.includes('شهور عمل') || src.includes('سنين خدمة');
});
check('no component promises lifetime work history',
  promiseIn.length === 0, promiseIn.join(','));

// Advisor: real view from a fresh state declares its limits.
const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const view = advisorDiagnosisRouteFixView(fresh);
const text = view.linesAr.join('\n');
check('advisor face declares press never builds or pays',
  text.includes('الضغط ما بيبنيش ولا يدفع'));
check('advisor face declares no hiring or auto-fix',
  text.includes('ولا يشغّل حد ولا يصلح السبب'));
check('advisor face declares no guarantee one step fixes all',
  text.includes('مفيش ضمان خطوة تحل الكل'));
const segments = view.linesAr.flatMap((l) => l.split('\n'));
check('every advisor segment under 12 words',
  segments.every((s) => words(s) < 12),
  segments.filter((s) => words(s) >= 12).join(' | '));

// Face defect: explicit breaks must survive rendering.
const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
check('advisor lines preserve explicit breaks',
  overlay.includes(
    '<div key={line} className="text-[#4F3F2B] font-bold leading-relaxed whitespace-pre-line">{line}</div>'));
check('investment lines preserve explicit breaks',
  overlay.includes(
    '<div key={line} className="text-[#4F3F2B] font-bold whitespace-pre-line">{line}</div>'));
check('no bare line div swallows breaks in advisor overlay',
  !overlay.includes('<div key={line}>{line}</div>'));

check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 940, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3940 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
