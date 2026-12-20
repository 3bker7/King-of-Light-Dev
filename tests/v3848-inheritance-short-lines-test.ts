// V3.848 — citizen-card inheritance trust line was one 15-word visual
// line, and a received-inheritance line could join past 12 words
// (name + relation + gold trust + lands + outfits), past احمد's
// under-12 law (2026-12-17). Each fact is now its own short line.
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const src = readFileSync(
  new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');

// The joined trust sentence must be gone as a single visual line.
check(!src.includes('أمانة ميراث محفوظة لدى قصر الشعب حتى الرشد:'),
  'joined trust line gone');
check(!src.includes('لا تُنفق ولا تُمسّ قبل بلوغه 18.'),
  'joined trust tail gone');
// Received assets must not join onto the gold line with separators.
check(!src.includes('` · ${r.cubeIds.length} أرض/مشروع`'),
  'joined lands separator gone');
check(!src.includes('` · ${r.outfitCount} زي`'),
  'joined outfits separator gone');

// Each fact stands in its own block line, under 12 words.
const lines = [
  'أمانة ميراث محفوظة لدى قصر الشعب.',
  'لا تُنفق قبل بلوغه 18.',
];
for (const l of lines) {
  check(words(l) < 12, `short: ${l}`, `${words(l)} words`);
  check(src.includes(`<span className="block">${l}</span>`),
    `own block line: ${l}`);
}
// Amount and each received asset are their own block lines.
check(src.includes('<span className="block">حتى الرشد: {formatSilverAmountAr(inheritanceView.trustSilver)}.</span>'),
  'trust amount own block line');
check(src.includes('<span className="block">ورث عن {r.fromName} ({r.relationAr}):</span>'),
  'received heading own block line');
check(src.includes('<span className="block">{r.cubeIds.length} أرض/مشروع</span>'),
  'received lands own block line');
check(src.includes('<span className="block">{r.outfitCount} زي</span>'),
  'received outfits own block line');

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
