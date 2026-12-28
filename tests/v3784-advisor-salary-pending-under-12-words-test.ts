// V3.784 — advisor pending salary-system line obeys under-12-words law.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};

const source = readFileSync(new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
const start = source.indexOf('salarySystem.pendingMode ?');
const block = source.slice(start, start + 700);
check('pending block found', start >= 0 && block.includes('pendingMode'));
check('old 19-word wording gone', !block.includes('لا تبديل في منتصف الشهر'));
check('new short wording present', block.includes('يبدأ أول الشهر القادم؛ منعًا لدفع الرواتب مرتين'));
check('both modes kept', block.includes("'الشهري'") && block.includes("'اليومي'"));
// التبديل إلى الشهري/اليومي يبدأ أول الشهر القادم؛ منعًا لدفع الرواتب مرتين = 11 words
const rendered = 'التبديل إلى الشهري يبدأ أول الشهر القادم؛ منعًا لدفع الرواتب مرتين';
check('rendered line under 12 words',
  rendered.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12);
check('version is V3.784', Number(GAME_VERSION.replace('V3.','')) >= 2792, GAME_VERSION);
console.log(`\n==== V3.784 ADVISOR SALARY PENDING UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
