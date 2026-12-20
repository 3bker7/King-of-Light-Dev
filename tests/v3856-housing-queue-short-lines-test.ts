// V3.856 — housing queue summary in PalaceOfficesOverlay was one
// joined visual line reaching 12+ words, past احمد's under-12 law
// (2026-12-17). Each fact is now its own short visual line.
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const src = readFileSync(
  new URL('../src/components/PalaceOfficesOverlay.tsx', import.meta.url), 'utf8');

const joined = 'قائمة انتظار الإسكان: 3 طلب — بلا بيت دائم: 2 — في فندق: 1 — بلا أي سقف: 1 — لا طلبات سكن معلّقة حاليًا.';
check(words(joined) >= 12, 'joined housing queue line reached 12 words', `${words(joined)} words`);
check(!src.includes('طلب — بلا بيت دائم:'), 'long joined housing queue line gone');

for (const line of [
  'قائمة انتظار الإسكان: {requestsCountAr(housingQueue.length)}',
  'بلا بيت دائم: {citizensCountAr(housingView.homeless)}',
  'في فندق: {citizensCountAr(housingView.hotelResidents)}',
  'بلا أي سقف: {citizensCountAr(housingView.withoutAnyRoof)}',
  'لا طلبات سكن معلّقة حاليًا.',
]) {
  check(words(line.replace(/\{[^}]+\}/g, '0')) < 12, `short: ${line}`);
  check(src.includes(`className="block">${line}</span>`),
    `own block line: ${line}`);
}

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
