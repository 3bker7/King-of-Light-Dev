// V3.857 — absence gate in App.tsx rendered declarationAr/limitsAr
// in plain <p> elements, collapsing their embedded line breaks into
// one visual paragraph past احمد's under-12 law (2026-12-17). The
// gate now preserves line breaks; every segment stays under 12 words.
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const clock = readFileSync(
  new URL('../src/game/absenceClock.ts', import.meta.url), 'utf8');

const joined =
  'لا اتصال الآن للتحقق من الوقت خارج ساعة الجهاز، فتوقفت تسوية الغياب ولم تُمنح أي مدة. أعد المحاولة عند عودة الاتصال، أو ادخل دون احتساب هذه الغيبة.';
check(words(joined) >= 12, 'collapsed declaration reached 12 words',
  `${words(joined)} words`);
check(app.includes('className="mt-3 text-sm leading-7 whitespace-pre-line"'),
  'declaration preserves line breaks');
check(app.includes('className="mt-2 text-xs leading-6 text-amber-100/80 whitespace-pre-line"'),
  'limits preserve line breaks');

// Every player-facing absence segment (declaration + limits) < 12 words.
for (const src of [app, clock]) {
  for (const m of src.matchAll(/'([^'\n]*(?:\\n[^'\n]*)+)'/g)) {
    const s = m[1];
    if (!/غيبة|غياب|الجهاز|الاتصال|الموثّق|موثوق/.test(s)) continue;
    for (const seg of s.split('\\n')) {
      check(words(seg) < 12, `short segment: ${seg.slice(0, 40)}`,
        `${words(seg)} words`);
    }
  }
}

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
