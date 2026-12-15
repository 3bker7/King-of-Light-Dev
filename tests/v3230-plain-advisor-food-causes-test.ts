// V3.230 plain advisor slice + food-cause acceptance.
// ChatGPT chose advisor first: recorded food-shortage causes
// (lastMonthStats.foodShortageCauses, computed by explainFoodShortage
// in spending) shown at most six, recorded order preserved, each
// with its existing arm_theme deep link, no alert when unmetFood=0,
// and no treasury/stock/simulation writes. Gemini's short advisor
// descriptor is pinned; long/technical player words must not return.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { computeAdvisorBriefing } from '../src/game/advisor';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const read = (f: string) => readFileSync(f, 'utf8');

function briefingWith(stats: Record<string, unknown>) {
  const s = createFreshGameState();
  return computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0, ...stats } as never,
    citizens: [], totalMonths: 1, peoplesBank: s.peoplesBank, cubes: s.cubes,
    prices: createInitialPrices(), gold: 500, citizenWealth: 0,
    population: 10, satisfaction: 85,
  });
}

// Eight recorded causes -> exactly the first six, in order, verbatim,
// each carrying its own existing build deep link.
const causes = Array.from({ length: 8 }, (_, i) => `سبب غذاء مسجل رقم ${i + 1}`);
const roots = ['farm', 'mill', 'bakery', 'well', 'shop', 'farm', 'mill', 'bakery'];
const stats = { unmetFood: 4, foodShortageCauses: [...causes], foodShortageCauseRoots: [...roots] };
const before = JSON.stringify(stats);
const b = briefingWith(stats);
const shown = b.lines.filter((l) => causes.includes(l.textAr));
ok(shown.length === 6, 'at most six causes shown from eight');
ok(shown.every((l, i) => l.textAr === causes[i]), 'first six causes verbatim in recorded order');
ok(shown.every((l, i) => l.action.type === 'arm_theme' && (l.action as { themeId?: string }).themeId === roots[i]),
  'each cause button is its existing build action');
ok(!b.lines.some((l) => l.textAr === causes[6] || l.textAr === causes[7]), 'causes seven and eight not shown');
ok(JSON.stringify(stats) === before, 'briefing reads stats without writing them');

// No problem -> no food alert, even if stale causes are present.
const quiet = briefingWith({ unmetFood: 0, foodShortageCauses: causes, foodShortageCauseRoots: roots });
ok(!quiet.lines.some((l) => causes.includes(l.textAr) || l.textAr.includes('لم يجد غذاءً')),
  'no food alert when unmetFood is zero');

// Plain advisor words (Gemini descriptor + short headings/empty states).
const advisor = read('src/components/AdvisorOverlay.tsx');
const bourse = read('src/components/BoursePanel.tsx');
for (const s of [
  'اقتراح سريع لخطوتك الجاية في اللعب',
  'حال المملكة اليوم', 'المواد الأساسية', 'عروض واتفاقات اليوم',
  'أخبار الناس اليوم', 'مفيش طلبات استثمار دلوقتي',
  'أول تقرير ييجي آخر اليوم الأول', 'مفيش توجيه باقي بعد مراجعة أسبابه على حال المملكة دلوقتي.',
]) ok(advisor.includes(s), `plain advisor text: ${s}`);
for (const s of [
  'مقامات صريحة', 'نبض المواطنين', 'جوائز وهمية', 'لور إنجوبيا',
  'عجز الأصل', 'بوابة المساهمة الذاتية', 'رأس مال عامل',
  'سيولته', 'صافي ثروته', 'قبول الوعد وحجز الضمان',
]) ok(!advisor.includes(s), `long/technical advisor word gone: ${s}`);

// Market wording matches the fail-closed shared market: deposits and
// new listings paused, exits open; never an unlimited-trade promise.
ok(bourse.includes('السوق المشترك مفتوح') && bourse.includes('7500'), 'shared market open capped wording');
ok(bourse.includes('تقدر تنشر وتشتري وتسحب وتحصّل'), 'shared market actions wording');
ok(!bourse.includes('بورصة مفتوحة') && !bourse.includes('بلا سقف'), 'no unlimited market promise');

// No English technical words inside Arabic player strings on these
// two screens (code identifiers outside strings are not player text).
for (const [name, src] of [['advisor', advisor], ['bourse', bourse]] as const) {
  const arabicStrings = [...src.matchAll(/'([^'\n]*[\u0600-\u06FF][^'\n]*)'|`([^`\n]*[\u0600-\u06FF][^`\n]*)`/g)]
    .map((m) => (m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, ''));
  const bad = arabicStrings.filter((s) =>
    /\b(server|sync|cloud|session|escrow|liquidity|dashboard|online|offline|ID)\b/i.test(s));
  ok(bad.length === 0, `no English technical words in ${name} player strings ${bad.join(' | ')}`);
}

console.log(`v3230 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
