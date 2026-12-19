// V3.849 — palace inspector diamond-store signpost was one 15-word
// visual line, past احمد's under-12 law (2026-12-17). Each fact is
// now its own short line.
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const src = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');

check(!src.includes('صندوق الماس وحزم المظهر له مبناه المستقل بجانب القصر —'),
  'joined signpost line gone');

const lines = [
  'صندوق الماس وحزم المظهر له مبناه المستقل بجانب القصر.',
  'اضغط عليه في العالم لتفتح المتجر.',
];
for (const l of lines) {
  check(words(l) < 12, `short: ${l}`, `${words(l)} words`);
  check(src.includes(`<span className="block">${l}</span>`),
    `own block line: ${l}`);
}

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
