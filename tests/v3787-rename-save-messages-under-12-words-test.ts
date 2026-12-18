// V3.787 — rename save-failure messages obey under-12-words law.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const source = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const messages = [
  'الاسم اتغيّر، لكن حفظ الجهاز فشل: فضّي مساحة وحاول تاني.',
  'اتحفظ محليًا؛ مكان مملكتك بالعالم مش معروف. ادخله وحاول تاني.',
  'اتحفظ محليًا؛ حفظ العالم المشترك فشل. تحقق وحاول تاني.',
];
check('old 19-word device message gone', !source.includes('مساحة التخزين ممتلئة أو المتصفح مانع الحفظ'));
check('old 19-word unknown-place message gone', !source.includes('مكان مملكتك في العالم المشترك'));
check('old 13-word world message gone', !source.includes('لكن الحفظ في العالم المشترك فشل'));
for (const [i, message] of messages.entries()) {
  check(`message ${i + 1} present`, source.includes(message));
  check(`message ${i + 1} under 12 words`, words(message) < 12, `${words(message)}`);
}
check('version is V3.787', GAME_VERSION === 'V3.787', GAME_VERSION);
console.log(`\n==== V3.787 RENAME SAVE MESSAGES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
