# ⛔ SUPERSEDED — DO NOT USE (2026-11-25 12:45 UTC)
# Commit f969faf ("refactor: remove land requests and private sector ads", 2026-11-25T10:53:11Z)
# already removed all 3 duplicates on GitHub. The line numbers below were computed
# against 36f3336 and now point at LIVE code (Inspector line 33 is now `Trash2,`;
# WorldEngine 169–212 is now camera/setup code). Following them would BREAK the build.
# See also: noor-alshaab-micro-repair.patch is superseded for the same reason.

# الإصلاح المصغّر — تعديل يدوي من واجهة GitHub (بدون دخول Muse وبدون Gemini)

تاريخ التحضير: 2026-11-25 (12:36 بتوقيت القاهرة).
الأساس: الكوميت الحالي على GitHub هو 36f3336، والباتش
`noor-alshaab-micro-repair.patch` (87 سطر حذف، صفر إضافة) اتأكد إنه بيتركب
نضيف عليه (`git apply --check` ناجح بتاريخ 2026-11-25)، واتفحص قبل كده:
فحص الأنواع صفر أخطاء + البناء ناجح + منطق اللعبة 53/54.

الفكرة: نفس الحذفوات الـ3، لكن أحمد يعملها بنفسه من محرر GitHub على المتصفح
(هو صاحب الريبو وغالباً داخل بحسابه أصلاً) — فلا يحتاج دخول GitHub محفوظ عند Muse،
ولا لصق برومبت في AI Studio، ولا توكنز Gemini.

## الترتيب مهم: من تحت لفوق

احذف من الأسفل للأعلى حتى لا تتغير أرقام السطور أثناء التعديل.

### 1) `src/world3d/WorldEngine.ts` — السطور 780 إلى 821

احذف النسخة **الثانية** من `rebuildPrivatePennants` بالكامل:
- تبدأ بالسطر 780: `private rebuildPrivatePennants(cubes: Cube[]): void {`
- تنتهي بالسطر 821: `}` (قبل السطر الفارغ 822 و`private rebuildTerrainVerticesAndColors`)
- النسخة الأولى (سطور 737–778) **تبقى كما هي — لا تلمسها**.
- في نفس جلسة التعديل على الملف، قبل الحفظ، نفّذ الخطوة 2 أيضاً ثم احفظ مرة واحدة.

### 2) `src/world3d/WorldEngine.ts` — السطور 169 إلى 212

احذف النسخة **الثانية** من `createPrivatePennantTexture` بالكامل:
- تبدأ بالسطر 169: `// Element 5.2: Cached golden pennant texture for built private-sector buildings`
- ثم السطر 170: `function createPrivatePennantTexture(): THREE.CanvasTexture {`
- تنتهي بالسطر 212: `}` (قبل السطر الفارغ 213 و`export class WorldEngine {`)
- النسخة الأولى (سطور 125–167) **تبقى كما هي — لا تلمسها**.

### 3) `src/components/Inspector.tsx` — السطر 33 فقط

احذف سطر الاستيراد المكرر:
- السطر 32: `import { ageYears } from '../game/citizens';` ← يبقى
- السطر 33: `import { ageYears } from '../game/citizens';` ← يُحذف (نفس السطر مكرر)

## خطوات GitHub

1. افتح الملف على github.com/3bker7/King-of-Light (فرع main).
2. زر التعديل (✎) أعلى الملف، حدّد السطور واحذفها، ثم Commit (رسالة مقترحة:
   `fix: remove 3 duplicated paste blocks`).
3. كرر للملف الثاني. (ملاحظة: تعديلا WorldEngine في جلسة واحدة = كوميت واحد.)

## بعد الرفع

أحمد يقول «اترفع» — بيرو يفحص رأس GitHub الجديد بنفسه (لازم فحص الأنواع = صفر)
وبعدها يرسل جزء البنك (Part B) كبرومبت مستقل.

## تحذير واحد

نفّذ هذا فقط إذا لم تكن هناك تعديلات غير مرفوعة في AI Studio بعد الكوميت 36f3336.
لو فيه تعديلات لسه ما اترفعتش، قل لبيرو أولاً قبل التعديل حتى لا يحدث تعارض.
