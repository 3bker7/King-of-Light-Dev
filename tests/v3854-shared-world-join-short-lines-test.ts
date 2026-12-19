// V3.854 — shared-world join note was one visual paragraph of
// 17 words, past احمد's under-12 law (2026-12-17). Each fact is
// now its own short visual line.
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const src = readFileSync(
  new URL('../src/components/SharedWorldOverlay.tsx', import.meta.url), 'utf8');

const joined = 'اللعب على جهازك لا يتطلب حساباً. عند الانضمام تُسجَّل مملكتك بجوار الممالك القائمة وتنضم إلى بورصة العالم المشتركة.';
check(words(joined) >= 12, 'joined note reached 12 words', `${words(joined)} words`);
check(!src.includes('بجوار\n                الممالك القائمة'), 'long joined note gone');

for (const line of [
  'اللعب على جهازك لا يتطلب حساباً.',
  'عند الانضمام تُسجَّل مملكتك بجوار الممالك القائمة.',
  'وتنضم إلى بورصة العالم المشتركة.',
]) {
  check(words(line) < 12, `short: ${line}`, `${words(line)} words`);
  check(src.includes(`className="block">${line}</span>`),
    `own block line: ${line}`);
}

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
