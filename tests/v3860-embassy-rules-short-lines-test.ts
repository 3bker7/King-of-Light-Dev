// V3.860 — embassy rules note was one visual paragraph of 27
// words, past احمد's under-12 law (2026-12-17). Each fact is
// now its own short visual line.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const src = readFileSync(
  new URL('../src/components/EmbassyOverlay.tsx', import.meta.url), 'utf8');

const joined =
  'رسم الشهر المدفوع مش بيترجع. طلب الحلّ يسري من الشهر الجاي بعد رسم الشهر الجاري. الحد الأقصى 4 سفارات غير منحلّة، والطلبات المستنية داخلة في الحد.';
check(words(joined) >= 12, 'joined embassy note reached 12 words',
  `${words(joined)} words`);
check(!src.includes('رسم الشهر المدفوع مش بيترجع. طلب الحلّ'),
  'long joined note gone');

for (const line of [
  'رسم الشهر المدفوع مش بيترجع.',
  'طلب الحلّ يسري من الشهر الجاي.',
  'بعد رسم الشهر الجاري.',
  'الطلبات المستنية داخلة في الحد.',
]) {
  check(words(line) < 12, `short: ${line}`, `${words(line)} words`);
  check(src.includes(`className="block">${line}</span>`),
    `own block line: ${line}`);
}
check(src.includes('className="block">الحد الأقصى {nonDissolvedEmbassiesCountAr(MAX_EMBASSY_AGREEMENTS_PER_KINGDOM)}.</span>'),
  'own block line: embassy cap');
check(GAME_VERSION === 'V3.860', 'version is V3.860', GAME_VERSION);

console.log(`\n==== V3.860 EMBASSY RULES SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
