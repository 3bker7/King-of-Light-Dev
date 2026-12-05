# نور الشعب — برومبت إصلاح مصغّر 2: توحيد أسماء حقول البنك

## اللي حصل (متحقق منه عند بيرو، 2026-11-25)
البنك **اتبنى ووصل GitHub** المرة دي (كوميت 0f8502d): `bank.ts` كامل بكل الثوابت والأقساط والحجز والبوت، والأكشنز مربوطة، والواجهة موجودة. الـtimeout قطع الجلسة في **آخر خطوة**: توحيد أسماء الحقول بين الملفات. النتيجة 35 خطأ أنواع من 4 أسباب صغيرة بس — وكل الكود بيستخدم أسماء البرومبت، وملف الأنواع لوحده بيستخدم أسماء تانية. الإصلاح كله ~6 تعديلات في 3 ملفات.

## الصق ده بس

```
MICRO-FIX — Noor Al-Shaab bank integration: unify field names. The bank logic is built; only naming mismatches remain (35 type errors, 4 causes). Do ONLY the edits below. No new features, no logic changes, no file rewrites.

1. src/game/types.ts — rename fields to the names all other code already uses:
   - In BankLoan: `term` -> `termMonths`; `monthsRemaining` -> `monthsElapsed`; `missedInstallments` -> `missedCount`. Keep every other field exactly as it is (including `profit`).
   - In PeoplesBank: `lastTradeSummaryAr` -> `lastTradeAr`. Keep `totalTrades` and `lastTradeMonth`.
   - In PalaceOfPeople: make the field optional — `totalSinksCollected?: number`. Do not add it anywhere else.

2. src/game/bank.ts (line 1) — STRINGS is imported from the wrong module: remove STRINGS from the './constants' import and import it from './strings' instead (other game files already do exactly this).

3. src/components/BankOverlay.tsx — same STRINGS fix: remove it from the '../game/constants' import and import it from '../game/strings'. Also fix the PriceMap indexing error (around line 97) by typing the key as a traded-resource key (for example `as TradedResourceKey`) — change nothing else about that line's logic.

RULES:
- Search each file for the exact text before editing; make the smallest edit that matches.
- If a type error remains after these edits, fix ONLY that error line and report it — do not regenerate code, do not rename anything else.

VERIFY AND STOP:
- Type check must report ZERO errors. Build must succeed.
- Report both results verbatim in at most 3 lines, then STOP. Do not start any other work.
```

## بعد ما يخلص
ارفع الكوميت وقولي «اترفع» — هسحب وأشغّل فحوصات البنك الرقمية بنفسي (رياضيات القرض 1000/6 شهور = 1100 والأقساط، الحجز بعد 3 تخلفات نشطة، استحالة الحجز أوفلاين، حدود البوت) قبل ما نعتبر البرومبت 5 مقفول.
