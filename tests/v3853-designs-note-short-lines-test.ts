// V3.853 — designs-store note was one visual paragraph of 19 words,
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

const joined = 'كل تصميم موجود فعلًا لهذا المبنى في بيانات اللعبة يظهر هنا — وما لا يظهر غير موجود بعد، لا مخفي.';
check(words(joined) >= 12, 'joined note reached 12 words', `${words(joined)} words`);
check(!src.includes('في بيانات اللعبة يظهر هنا'), 'long joined note gone');

for (const line of [
  'كل تصميم موجود لهذا المبنى يظهر هنا.',
  'وما لا يظهر غير موجود بعد.',
  'لا شيء مخفي عنك.',
]) {
  check(words(line) < 12, `short: ${line}`, `${words(line)} words`);
  check(src.includes(`className="block">${line}</span>`),
    `own block line: ${line}`);
}

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
