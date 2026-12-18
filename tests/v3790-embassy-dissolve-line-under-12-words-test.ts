// V3.790 — scheduled embassy dissolution note obeys under-12-words law.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const src = readFileSync(new URL('../src/components/EmbassyOverlay.tsx', import.meta.url), 'utf8');
const block = src.match(/hasDissolveScheduled && \(([\s\S]*?)\)\}/)?.[1] ?? '';
const lines = [
  'طلب الحل مسجل؛ يسري بمعالجة شهر الضيف X.',
  'بعد استحقاق رسم الشهر الجاري.',
  'قد يتأخر لغياب الضيف أو غلاء العالم.',
];
check('dissolve block found', block.length > 0);
check('old 26-word line gone', !src.includes('تم طلب الحلّ — يسري في معالجة شهر الضيف'));
for (const line of lines) {
  const literal = line.replace(' X.', '');
  check(`line present: ${literal}`, block.includes(literal), block);
  check(`line under 12 words: ${literal}`, words(line) < 12, `${words(line)}`);
}
check('effective month kept', block.includes('ag.dissolveEffectiveMonth'), block);
check('version is V3.790', GAME_VERSION === 'V3.790', GAME_VERSION);
console.log(`\n==== V3.790 EMBASSY DISSOLVE LINE UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
