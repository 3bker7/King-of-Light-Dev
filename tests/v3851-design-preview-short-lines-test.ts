// V3.851 — designs-store preview notice was one joined paragraph
// past احمد's under-12 law (2026-12-17). Each fact is now its own
// short visual line.
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const src = readFileSync(
  new URL('../src/components/DesignsStoreOverlay.tsx', import.meta.url), 'utf8');

check(!src.includes('يُشترَ شيء. إنهاء المعاينة يرجع'),
  'joined preview paragraph gone');

const lines = [
  'الشكل الذي تراه الآن معاينة مؤقتة.',
  'لم يُحفظ ولم يُشترَ شيء.',
  'إنهاء المعاينة يرجع شكلك المحفوظ بالضبط.',
];
for (const l of lines) {
  check(words(l) < 12, `short: ${l}`, `${words(l)} words`);
  check(src.includes(`<span className="block">${l}</span>`),
    `own block line: ${l}`);
}

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
