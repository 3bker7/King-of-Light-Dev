// V3.850 — dev-news local-mode empty state was one 16-word visual
// paragraph, past احمد's under-12 law (2026-12-17). Each fact is
// now its own short line.
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const src = readFileSync(
  new URL('../src/components/DevNewsPanel.tsx', import.meta.url), 'utf8');

check(!src.includes('أخبار المطوّر تصل عندما يكون العالم المشترك مفعّلًا — هذه النسخة'),
  'joined local-news paragraph gone');

const lines = [
  'أخبار المطوّر تصل مع العالم المشترك.',
  'هذه النسخة تعمل محليًا فقط.',
  'فلا أخبار بعد.',
];
for (const l of lines) {
  check(words(l) < 12, `short: ${l}`, `${words(l)} words`);
  check(src.includes(`<span className="block">${l}</span>`),
    `own block line: ${l}`);
}

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
