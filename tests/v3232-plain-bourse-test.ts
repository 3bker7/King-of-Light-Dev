// V3.232 plain bourse slice: short simple Arabic on the bourse and
// world-market texts, no economic rule/limit/mechanic change. The
// shared market stays truthfully closed for deposits and new offers
// (withdraw/collect/cancel open); no open/unlimited-trading promise.
// Disabled buy/sell buttons say why, from the same existing
// conditions that disable them.
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const panel = readFileSync('src/components/BoursePanel.tsx', 'utf8');
const strings = readFileSync('src/game/strings.ts', 'utf8');
const bourseBlock = strings.slice(strings.indexOf('  bourse: {'), strings.indexOf('  marketStory: {'));
const storyBlock = strings.slice(strings.indexOf('  marketStory: {'), strings.indexOf('  // Mega-audit Tier 6 (conversation SEED)'));

for (const s of [
  'أسعار مملكتك بتتحرك بصفقاتك: الصغيرة تتراكم ضغطًا لخطوة نصف فضة. البيع نحو 70% من الشراء.',
  'ده آخر سعر عالم محفوظ. البيع نحو 70% من الشراء.',
  'أرخص من قيمته الأساسية', 'أغلى من قيمته الأساسية',
  'بِع على دفعات ومتستناش',
  'بصراحة: النصيحة دي مبنية على رجوع السعر لقيمته الأساسية خلال ٧ أيام.',
]) ok(bourseBlock.includes(s), `plain bourse string: ${s}`);

for (const s of [
  'ليه الأسعار اتحركت؟',
  'لسه مفيش أحداث كبيرة. لما سعر يتحرك جامد أو سلعة تقل، السبب هيتكتب هنا.',
  'قليل: المخزون يكفي', 'فلوسه ضيقة: مش مكفية أجوره وشغله الجاي',
  'بيخسر من ثلاثة أيام — هيتباع لسداد ديونه',
  'الأجور المتأخرة اتدفعت الأول',
]) ok(storyBlock.includes(s), `plain market-story string: ${s}`);

// Truthful closed shared market, in both the panel and the explainer.
ok(panel.includes('السوق المشترك مفتوح: إيداع لحد 7500 فضة و240 وحدة بضاعة في اليوم بعمولة 5%، وتقدر تنشر وتشتري وتسحب وتحصّل.'),
  'panel says shared market open with daily cap and fee');
ok(strings.includes('سوق مفتوح بين ممالك لاعبين حقيقيين') && strings.includes('7500 فضة و240 وحدة بضاعة في اليوم بعمولة إيداع 5%'),
  'world-market explainer says the same');
for (const s of ['لا يوجد حد', 'بدون حد', 'بلا حد', 'تداول مفتوح', 'البورصة مفتوحة', 'اشتري وبِع بحرية'])
  ok(!panel.includes(s) && !bourseBlock.includes(s), `no open/unlimited promise: ${s}`);

for (const s of [
  'راجع مخزون الأكل والأساسيات وخطط الإنتاج.',
  'روح مكتب العمل في القصر، أو ابنِ المكان الناقص.',
  'حساب المطوّر للإدارة بس: مفيش شراء ولا بيع منه، مشاهدة فقط.',
  'تجارة الممالك المجاورة',
  'بنبيع الزيادة عن احتياجنا بس، وبنشتري اللي ناقصنا من زيادتهم.',
  'تكلفة المعيشة:', 'تكلفة المعيشة الطبيعية من 85 إلى 125',
  'الأجر الحقيقي: الأجر ده يشتري إيه فعلًا من احتياجات المعيشة', 'حسب مصروف الشهر اللي فات',
  'التداول بالفضة:', 'المال يفضل مع المواطن:',
  'أعمال فلوسها تكفي أقل من ٣ أيام:', 'فلوسه ضيقة',
  'صندوق قصر الشعب مش مكفي يشتري وحدة دلوقتي',
  // Disabled reasons, from the existing disabling conditions.
  'ذهبك وفضتك مش مكفيين للشراء دلوقتي.',
  'مفيش مخزون من السلعة دي للبيع.',
  'سعر البيع صفر دلوقتي، فمفيش بيع.',
]) ok(panel.includes(s), `plain bourse panel text: ${s}`);

// The reasons are wired to the same conditions that disable the buttons.
ok(panel.includes('!developerMarketBlocked && maxBuy <= 0'), 'buy reason tied to maxBuy condition');
ok(panel.includes('!developerMarketBlocked && !canSellAny'), 'sell reason tied to canSellAny condition');
ok(panel.includes('disabled={developerMarketBlocked || maxBuy < qty}'), 'buy buttons still disabled by same condition');
ok(panel.includes('disabled={developerMarketBlocked || !canSellAny || maxSell < qty}'), 'sell buttons still disabled by same condition');

for (const s of [
  'وجهتك:', 'عنق الزجاجة', 'صمامات القصر', 'تُروى من العرض والطلب',
  'مشتري وبائع السوق', 'لا نقود من لا شيء', 'مؤشر سلة المعيشة',
  'النطاق الصحي', 'العامل الوسيط', 'نسبة التداول الفضي',
  'بقاء القيمة عند المواطن', 'تغطيتها النقدية', 'ضيق سيولة',
  'لا يكفي لشراء وحدة حالياً',
]) ok(!panel.includes(s), `long/technical panel text gone: ${s}`);

for (const s of [
  'تنبيه صدق من مستشارك', 'ضجيج السوق', 'أدنى من قيمته الأساسية',
  'أعلى من قيمته الأساسية', 'سجل السوق', 'ضيق السيولة', 'الإعسار',
  'صُفّي عمل', 'اتسع سقف سعره', 'يُقرَّب لأسفل',
]) ok(!bourseBlock.includes(s) && !storyBlock.includes(s), `long/technical string gone: ${s}`);

// No English technical words inside the Arabic player texts of the
// bourse strings / market story (identifiers and comments excluded:
// only quoted Arabic-bearing literals are checked).
const arabicLiterals = (src: string) =>
  [...src.matchAll(/'([^'\n]*[\u0600-\u06FF][^'\n]*)'|`([^`\n]*[\u0600-\u06FF][^`\n]*)`/g)]
    .map((m) => m[1] ?? m[2]);
for (const [name, src] of [['bourse strings', bourseBlock], ['market story', storyBlock]] as const)
  for (const lit of arabicLiterals(src))
    ok(!/[A-Za-z]{2,}/.test(lit.replace(/\$\{[^}]*\}/g, '')), `${name} Arabic text has no English word: ${lit}`);

console.log(`v3232 plain bourse: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
