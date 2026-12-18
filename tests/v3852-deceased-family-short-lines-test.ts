// V3.852 — People's House deceased-family line joined both parents
// and a former spouse into one visual line reaching 12 words with
// two-word names, past احمد's under-12 law (2026-12-17). Each
// deceased relative is now its own short visual line.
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

// Worst real case before the fix: two-word names throughout.
const joined = 'الوالدان: سامي المغربي (متوفى)، ليلى السيناوي (متوفى) · زوج سابق: عمر النوبي (متوفى)';
check(words(joined) >= 12, 'joined line reached 12 words', `${words(joined)} words`);
check(!src.includes(".join('، ')"), 'deceased parents no longer joined inline');
check(!src.includes("deceasedSpouse && ' · '"), 'spouse no longer glued to parents line');

for (const line of ['الوالد: سامي المغربي (متوفى)', 'زوج سابق: عمر النوبي (متوفى)']) {
  check(words(line) < 12, `short: ${line}`, `${words(line)} words`);
}
check(src.includes('className="block">\n                                الوالد: {p.name} (متوفى)'),
  'each deceased parent own block line');
check(src.includes('className="block">\n                                زوج سابق: {deceasedSpouse.name} (متوفى)'),
  'deceased former spouse own block line');

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
