# أدلة monthlyProcessor — لا ازدواج ولا فقد (للمجلس/DeepSeek)

تاريخ: 2026-12-13. الإصدار V3.131. هذا مقتطف أدلة بأرقام أسطر لأن DeepSeek لا يقرأ الملف كاملًا (404/اقتطاع). كل رقم سطر من الملفات الحالية في ريبو التطوير.

## هوية الأجر الخاص (لكل إعلان وظيفة ممتلئ)
- `src/game/taxPolicy.ts:74-79` (take): `credit = round(w*(1-p/100))`، `withheld = w - credit` ⇒ credit+withheld = w بالضبط.
- `src/game/taxPolicy.ts:96-97` (grant): `bonus = min(cap, desiredBonus)`، `credit = w + bonus` ⇒ credit-bonus = w.
- `src/game/taxPolicy.ts:69,100` (none): credit=w, withheld=0, bonus=0.
- `src/game/privateJobs.ts:429-439`: مالك يُخصم w كاملًا من محفظته الكلية (ذهب+فضة، purseAdd بقيمة فضة دقيقة).
- `src/game/privateJobs.ts:441`: عامل يُضاف tr.credit فقط.
- `src/game/privateJobs.ts:448-460`: سياسة take مع substrate: remitted+pocketed=withheld؛ pocketed يعود لمحفظة المالك (داخل ثروة المواطنين)، taxWithheld يجمع remitted فقط. بلا substrate: taxWithheld += withheld كاملًا.
- `src/game/privateJobs.ts:465`: grantsPaid += bonus مرة واحدة.
- النتيجة المواطنية: Δcitizens = -remitted + bonus (take: -withheld؛ grant: +bonus). مثبت باختبار `tests/v3131-partner-purse-test.ts` (take delta=-500 فضة عند w=20,p=25؛ grant delta=+400 عند bonus=4).

## رجل الخزينة في monthlyProcessor (لا خصم ثانٍ)
- `src/game/monthlyProcessor.ts:1418-1427`: prePrivateCitizenWealth قبل الأجر، ثم citizens = privPayRes.citizens (الخصم المواطني حدث مرة واحدة داخل runPrivatePayroll).
- `src/game/monthlyProcessor.ts:1446-1463`: privSlice بثروة ما قبل الأجر، transferGold citizens->treasury بمبلغ taxWithheld (remitted فقط) — هذا ينقل رجل الخزينة فقط؛ لا يمس مصفوفة citizens (لا citizenShares/citizenId فلا خصم فردي ثانٍ).
- `src/game/monthlyProcessor.ts:1466-1474`: transferGold treasury->citizens بمبلغ grantsPaid — رجل خزينة فقط بنفس المنطق.
- `src/game/monthlyProcessor.ts:1476-1477`: gold = privSlice.gold؛ citizenWealth يُعاد حسابه من مصفوفة citizens الفعلية — قيمة الشريحة الوسيطة لا تُستخدم، فلا عدّ مزدوج ولا فقد.
- `src/game/monthlyProcessor.ts:1479-1495`: totalTaxWithheld/totalGrantsPaid تجميع تقارير فقط (ledger labels)، لا حركة مال إضافية.
- الخلاصة: Δcitizens + Δtreasury = (-remitted+bonus) + (remitted-bonus) = 0 بالضبط. لا خلق ولا حذف ولا ازدواج.

## فقر/محفظة/تشغيل (اعتراض DeepSeek)
- فقر محفظة: `tests/economy-certification-test.ts:222-224` purse = wealth + wageSilver/100 < minimumWage؛ فقر دخل: seatWage + purse/12 < minimumWage. المقام بالغون فقط، والوفيات/الهجرة تُطبع مع النسبة (سطر ~337).
- سلة حية: `tests/economy-certification-test.ts:~255` 30 وحدة ×1.5 × سعر crops حي ÷100 = 5 ذهب/فرد عند التأسيس؛ أسرة 4 = 20 مقابل أجر 12.
- بدل معيشة: `src/game/livingAllowance.ts:259-269` basket = أعضاء × unitCost حي؛ due = max(0, basket-income)؛ توزيع تناسبي عند ربط السقف (V3.97).
- تشغيل: مقعد حقيقي فقط (jobCubeId بثيم قائم أو employerId)، لا أسماء على قائمة.

## تشابه قرار/اقتصاد/حركة — افتراضيات محايدة بلا فرض
- `src/game/pathMemory.ts:132-152` حالة تأسيس محايدة واحدة لكل الممالك (لا فئة مفروضة)؛ التمايز من أدلة شهرية فقط (حزم V3.127 صفرية المجموع تقريبًا).
- قياس seed11: قرار خاص 25% شهر6 (محل وحيد مقابل 4) لكن 82.86% شهر12 — إكمال السلاسل يعيد التقارب؛ هذا فشل تصميم مسجل لا ذنب لاعب، والمقياس الرسمي قرار احمد.
- Gemini T16-T30: محتواها لم يصل هذا الوكيل (إشعارات جاهزية فقط، حد يتجدد 06:09) — تُفحص عند وصول المحتوى، لا تُربط عمياء ولا يُدّعى فحصها.
