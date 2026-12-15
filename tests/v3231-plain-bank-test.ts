// V3.231 plain bank slice: short simple Arabic on the bank screen
// (title, description, buttons, error and disabled reasons), no new
// transactions, interest, limits or mechanics, and no economic rule
// change — error strings only in bank.ts. Disabled buttons must say
// why, from the same existing conditions that disable them.
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const bank = readFileSync('src/components/BankOverlay.tsx', 'utf8');
const logic = readFileSync('src/game/bank.ts', 'utf8');

for (const s of [
  'قرض حسن برهن أرض، واستصناع بناء من بنك الشعب',
  'ذهب القصر: منه القروض الحسنة، وإليه رسوم العالم.',
  'قرضك الحسن', 'ثقة القصر:',
  'قرض قائم — ترد أصله بس، من غير أي زيادة',
  'أقساط فاتت:', 'المطلوب كله (أصل بس)', 'الأرض المرهونة',
  'ادفع الكل دلوقتي', 'عشان تدفع الكل',
  'عايز قرض كام؟ (ذهب)', 'أكتر حاجة:', 'هترده على كام شهر؟',
  'اختار أرض للرهن:', 'مفيش أرض تنفع للرهن دلوقتي.',
  'هترد كله:', '(أصل القرض بس)', 'كل شهر:',
  'اطلب القرض',
  'استصناع البناء', 'مش مفعّل', 'موقوف لتعثر الدفع', 'اتدفع كله',
  'البنك يبني لك المبنى ويتحمل خطر عدم التسليم.',
  'ما يزيدش بالتأخير أبدًا',
  'شروط الاستصناع — مش سهلة:',
  'مفيش تمويل كامل', 'سجل نضيف: مفيش متأخرات',
  'اثبت دخل شهر كامل الأول', 'الأرض ما بتستصنعش',
  'أكتر ما البنك يقدر يستصنعه دلوقتي:',
  'ربح البنك المعلن', 'فعّل استصناع البناء', 'فعّله من جديد',
  'المتاح دلوقتي:', 'مبلغ معروف عند التعاقد',
  'تكلفة البناء:', 'الربح المتفق عليه:', 'الثمن كله:',
  'الثمن ما يزيدش', 'استصناع جديد موقوف لحد ما الدفع يستقر.',
  'بنك الشعب — بورصة وأرض', 'ثروته:', 'ذهب البنك',
  'قيمة سلعه في البورصة', 'أرض عنده', 'آخر حركة تداول:',
  'ما اتداولش الشهر ده',
  // Disabled reasons, from the existing disabling conditions.
  'اختار أرض للرهن الأول.',
  'قيمة الأرض أقل من القرض. اختار أرض تانية.',
  'ذهب قصر الشعب مش مكفي القرض ده دلوقتي.',
  'البنك ما يقدرش يستصنع دلوقتي.',
]) ok(bank.includes(s), `plain bank text: ${s}`);

for (const s of [
  'بوابة الأهلية', 'مساهمة ذاتية', 'قدرة سداد مثبتة', 'سقف متدرج',
  'رهن الكبار', 'صافي الثروة', 'سيولة', 'محفظة البورصة',
  'سداد كامل مبكر', 'إجمالي المستحق', 'المدفوع حتى الآن',
  'الأقساط المتعثرة', 'الحد الأقصى', 'تكلفة التصنيع',
  'الثمن المؤجل كاملًا', 'إنظار معسر', 'بحوزته', 'لم يتداول',
  'مجمّد', 'مسدّد بالكامل', 'غير مفعّل',
]) ok(!bank.includes(s), `long/formal bank word gone: ${s}`);

// Short error messages; the checks that produce them are untouched.
for (const s of [
  'مبلغ القرض خارج الحد المسموح', 'مدة القرض مش صح',
  'عندك قرض قائم أصلًا', 'أرض من المختارة ما تنفعش للرهن',
  'قيمة الأرض المرهونة أقل من القرض',
  'ذهب قصر الشعب مش مكفي القرض ده',
  'مفيش قرض قائم تدفعه', 'ذهبك مش مكفي تدفع القرض كله',
  'الأرض دي مش عند بنك الشعب',
]) ok(logic.includes(s), `plain bank error: ${s}`);
for (const s of [
  'خارج الحدود المسموحة', 'غير مؤهلة للرهن', 'سيولة قصر الشعب غير كافية',
  'لا يوجد قرض حسن قائم', 'الذهب غير كافٍ', 'ليست بحوزة',
]) ok(!logic.includes(s), `formal bank error gone: ${s}`);

// Qard hasan stays principal-only in words and code: no interest
// vocabulary may appear on the bank screen.
ok(!/فائدة|فوائد|نسبة زيادة/.test(bank), 'no interest words on bank screen');
ok(bank.includes('const previewRepayable = effectivePrincipal;'),
  'repayable preview is still the principal itself');

// No English technical words inside Arabic player strings.
const arabicStrings = [...bank.matchAll(/'([^'\n]*[؀-ۿ][^'\n]*)'|`([^`\n]*[؀-ۿ][^`\n]*)`/g)]
  .map((m) => (m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, ''));
const bad = arabicStrings.filter((s) =>
  /\b(server|sync|cloud|session|escrow|liquidity|dashboard|online|offline|ID)\b/i.test(s));
ok(bad.length === 0, `no English technical words in bank player strings ${bad.join(' | ')}`);

console.log(`v3231 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
