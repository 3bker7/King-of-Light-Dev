// V3.855 — PRO speed note in TopBar was one visual paragraph
// (14/12 words; embedded \n collapsed without whitespace-pre-line),
// past احمد's under-12 law (2026-12-17). Each fact is now its
// own short visual line.
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const src = readFileSync(
  new URL('../src/components/TopBar.tsx', import.meta.url), 'utf8');

const joinedA = 'سرعة 5× من مزايا اشتراك PRO — حسابك الحالي مجاني، فالسرعة القصوى المتاحة 2×. صفحة الاشتراك قيد التجهيز.';
const joinedB = 'سرعات الزمن العالية حتى 10× من مزايا اشتراك PRO — صفحة الاشتراك قيد التجهيز.';
check(words(joinedA) >= 12, 'joined speed note reached 12 words', `${words(joinedA)} words`);
check(words(joinedB) >= 12, 'joined generic note reached 12 words', `${words(joinedB)} words`);
check(!src.includes('حسابك الحالي مجاني، فالسرعة'), 'long joined speed note gone');
check(!src.includes('حتى 10× من مزايا اشتراك\\nPRO'), 'long joined generic note gone');

for (const line of [
  'حسابك الحالي مجاني.',
  'السرعة القصوى المتاحة 2×.',
  'صفحة الاشتراك قيد التجهيز.',
  'سرعات الزمن العالية حتى 10×.',
  'من مزايا اشتراك PRO.',
]) {
  check(words(line) < 12, `short: ${line}`, `${words(line)} words`);
  check(src.includes(`className="block">${line}</span>`),
    `own block line: ${line}`);
}
check(src.includes('className="block">سرعة {proStubSpeed}× من مزايا اشتراك PRO.</span>'),
  'own block line: speed fact');

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
