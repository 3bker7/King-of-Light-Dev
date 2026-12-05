# نور الشعب — برومبت إصلاح مصغّر: احذف 3 تكرارات فقط، لا غير

## ليه البرومبت ده صغير كده؟
المرة اللي فاتت الجلسة ماتت من ناحية Google («الخدمة غير متاحة مؤقتاً») قبل ما أي حاجة تتحفظ — وGitHub لسه على حاله من غير أي كوميت جديد. فالمرة دي: مهمة واحدة صغيرة تخلص في دقائق، وبعد ما المشروع يبني على نظافة نبقى نلزق جزء البنك لوحده.

## الصق ده بس

```
MICRO-REPAIR — Noor Al-Shaab. Do ONLY the three deletions below. No new features, no refactoring, no other file changes.

1. src/components/Inspector.tsx — near the top, this line appears TWICE in a row:
   import { ageYears } from '../game/citizens';
   Delete the SECOND occurrence. Keep exactly one.

2. src/world3d/WorldEngine.ts — the function `createPrivatePennantTexture` is implemented TWICE (around lines 125 and 170). Compare both copies, keep the more complete one, delete the other copy entirely (its full function body, nothing else).

3. src/world3d/WorldEngine.ts — the method `rebuildPrivatePennants` is implemented TWICE (around lines 737 and 780). Compare both copies, keep the more complete one, delete the other copy entirely.

RULES:
- Search each file for the names above before editing; work only on what you find.
- Do not rewrite any file. Do not add or rename anything. Do not "improve" surrounding code.
- If a copy pair differs, keep the one that compiles with the rest of the file and say which you kept.

VERIFY AND STOP:
- Run the type check: it must report ZERO errors. Run the build: it must succeed.
- Report in at most 4 lines: which copy you kept in steps 2 and 3, the type-check result verbatim, the build result verbatim.
- Then STOP. Do not start any other work.
```

## بعد ما يخلص
- اتأكد إن التغيير اترفع على GitHub (كوميت جديد) وقولي «اترفع» — هسحب وأتحقق بنفسي إن الأخطاء الستة بقوا صفر، وبعدها أبعت لك جزء البنك (Part B من v2) لوحده كبرومبت منفصل.
