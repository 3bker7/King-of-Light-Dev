// V3.844 — advisor salary-choice note was one 13-word visual line and
// the switch button one 12-word line, past احمد's under-12 law (2026-12-17).
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const src = readFileSync(
  new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');

// The joined sentences must be gone as single visual lines.
check(!src.includes('حتى تختار، يعمل النظام اليومي (الأرخص). اختيارك يقفل'),
  'joined choice note gone');
check(!/يبدأ من أول الشهر القادم ويقفل لثلاثة شهور\s*\n\s*<\/button>/.test(src),
  'joined switch button gone');

// Each fact stands in its own block line, under 12 words.
const lines = [
  'حتى تختار، يعمل النظام اليومي (الأرخص).',
  'اختيارك يقفل لثلاثة شهور من بدء سريانه.',
  'يبدأ من أول الشهر القادم',
  'ويقفل لثلاثة شهور',
];
for (const l of lines) {
  check(words(l) < 12, `short: ${l}`, `${words(l)} words`);
  check(src.includes(`<span className="block">${l}</span>`),
    `own block line: ${l}`);
}

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
