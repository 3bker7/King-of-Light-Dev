// V3.223: story flip buttons must flip exactly once, one direction.
// Ahmed: «الزر الي بيقلب يمين وشمال بيتوه مره يعمل صح مره يعمل غلط»
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/components/LoreSlides.tsx', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name: string, ok: boolean) => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); };
t('swipe never starts on a button', src.includes("closest('button')"));
t('next uses functional update', src.includes('setI((v) => Math.min(slides.length - 1, v + 1))'));
t('prev uses functional update', src.includes('const prev = () => setI((v) => Math.max(0, v - 1))'));
t('no stale setI(i +/- 1)', !/setI\(i [+-] 1\)/.test(src));
t('swipe suppresses following image click', src.includes('Date.now() - swipedAt.current > 400'));
t('RTL swipe left=next right=prev', src.includes('if (dx < -40) next(); else if (dx > 40) prev();'));
t('both prev buttons use prev', (src.match(/onClick=\{prev\}/g) ?? []).length === 2);
console.log(`v3223 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
