// V3.3277 — phone menu text legibility guard (contrast + size, flag or fix).
//
// القانون (احمد، بريف 309056246): نص قائمة التليفون لازم يكون مقروء على
// شاشة هاتف — تباين كافي مع خلفيته وحجم واضح — والحارس **يعلّم أو
// يصلّح**، مش يرفض بس.
//
// تصريح صريح بالتكرار وإعادة التعريف:
//   الوحدتين اللي سلّمتهم قبل كده — phoneMenuTextContrastGuard (4:38) و
//   phoneMenuFontScaleGuard (5:18) — ملفاتهم اتشالت مع مسح /downloads
//   الساعة 6:06، ومش موجودين في إيدي دلوقتي ومش على الرأس كمان (مفيش
//   `src/ui/` على الرأس ومفيش أي أداة تباين فيه: بحثت عن
//   contrastRatio/relativeLuma/luminance فمفيش غير تعليق في textures.ts).
//   فحساب التباين معاد تعريفه **مرة واحدة هنا** وبس، ومصدَّر بأسماء
//   صريحة (relativeLuma/contrastRatio/MIN_CONTRAST_*) عشان أي دمج
//   مستقبلي يستوردهم بدل ما يكتب تالت نسخة.
//
// العتبات مشتقة، مش أرقام حرة:
//   - 4.5:1 و3:1 = WCAG 2.1 AA (نص عادي / نص كبير).
//   - «نص كبير» = 18pt أو 14pt عريض؛ بـCSS px على 96dpi:
//     18 × 96/72 = 24px، و14 × 96/72 = 18.67 → 19px (تقريب لفوق).
//   - أصغر حجم مقروء = 12px: ده أصغر حجم بيستخدمه التطبيق نفسه لنص
//     جملة (src/index.css:645 `.entry-welcome-actions p` و652
//     `.entry-redirect-warning`)، والـ11px في index.css:538 على
//     `.entry-footer` (تذييل) فمش مرجع لنص قائمة.
//
// نقطة التوصيل المجهولة معزولة ورا adapter مسمّى وله تنفيذ افتراضي:
// مفيش `phoneMenu` في الريبو أصلًا (بحثت: مفيش أي ملف phone/menu في
// src/components ولا أي ذكر لـphoneMenu)، فالحارس مابيخترعش API: بياخد
// الصفوف من `PhoneMenuLegibilityAdapter`، والتنفيذ الافتراضي بيرجّع
// قائمة فاضية (يعني «مفيش سطح موصول») بدل ما يفترض شكل بيانات.
//
// نقي: مابيلمسش أي ملف واجهة ولا حالة لعبة ولا اقتصاد.

export interface PhoneMenuTextRow {
  id: string;
  text: string;
  /** لون النص hex #rrggbb. */
  color: string;
  /** لون الخلفية hex #rrggbb. */
  background: string;
  fontSizePx: number;
  bold?: boolean;
  /** لون علامة تجارية ممنوع يتغيّر — لو التباين فاشل بيبقى غير قابل للإصلاح. */
  lockedColor?: boolean;
}

export interface PhoneMenuLegibilityAdapter {
  /** صفوف القائمة الحقيقية من سطح التطبيق. */
  rows(): readonly PhoneMenuTextRow[];
}

/** التنفيذ الافتراضي: مفيش سطح موصول — ولا صف واحد، ومفيش تخمين. */
export const DEFAULT_PHONE_MENU_ADAPTER: PhoneMenuLegibilityAdapter = {
  rows: () => [],
};

// ------------------------------------------------------------------ WCAG

export const MIN_CONTRAST_TEXT = 4.5;
export const MIN_CONTRAST_LARGE = 3;
export const LARGE_TEXT_PX = 24;
export const LARGE_BOLD_TEXT_PX = 19;
export const MIN_READABLE_PX = 12;

const HEX = /^#[0-9a-fA-F]{6}$/;

function assertHex(value: unknown, label: string): string {
  if (typeof value !== 'string' || !HEX.test(value)) {
    throw new Error(`${label} must be a #rrggbb colour`);
  }
  return value.toLowerCase();
}

function channels(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  ];
}

/** WCAG 2.1 relative luminance of a #rrggbb colour. */
export function relativeLuma(hex: string): number {
  const colour = assertHex(hex, 'colour');
  const [r, g, b] = channels(colour).map((v) =>
    v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.1 contrast ratio between two #rrggbb colours (1..21). */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuma(a);
  const lb = relativeLuma(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/** الحد المطلوب لنص بحجم/وزن معيّن. */
export function requiredContrast(fontSizePx: number, bold = false): number {
  const large =
    fontSizePx >= LARGE_TEXT_PX ||
    (bold && fontSizePx >= LARGE_BOLD_TEXT_PX);
  return large ? MIN_CONTRAST_LARGE : MIN_CONTRAST_TEXT;
}

export interface PhoneMenuTextCheck {
  id: string;
  contrast: number;
  required: number;
  sizeOk: boolean;
  contrastOk: boolean;
  ok: boolean;
  issues: string[];
}

/** فحص صف واحد: تباين + حجم. */
export function checkPhoneMenuText(row: PhoneMenuTextRow): PhoneMenuTextCheck {
  if (!row || typeof row !== 'object') {
    throw new Error('phone menu row is required');
  }
  if (typeof row.id !== 'string' || row.id.trim() === '') {
    throw new Error('phone menu row id is required');
  }
  if (typeof row.text !== 'string') {
    throw new Error(`phone menu row ${row.id}: text must be a string`);
  }
  if (
    typeof row.fontSizePx !== 'number' ||
    !Number.isFinite(row.fontSizePx) ||
    row.fontSizePx <= 0
  ) {
    throw new Error(`phone menu row ${row.id}: font size must be a positive number`);
  }
  const color = assertHex(row.color, `phone menu row ${row.id}: text colour`);
  const background = assertHex(row.background, `phone menu row ${row.id}: background colour`);

  const contrast = contrastRatio(color, background);
  const required = requiredContrast(row.fontSizePx, row.bold === true);
  const sizeOk = row.fontSizePx >= MIN_READABLE_PX;
  const contrastOk = contrast >= required;
  const issues: string[] = [];
  if (!sizeOk) {
    issues.push(`text too small: ${row.fontSizePx}px under ${MIN_READABLE_PX}px`);
  }
  if (!contrastOk) {
    issues.push(
      `contrast too low: ${contrast.toFixed(2)}:1 under ${required}:1`
    );
  }
  return {
    id: row.id,
    contrast,
    required,
    sizeOk,
    contrastOk,
    ok: sizeOk && contrastOk,
    issues,
  };
}

export interface PhoneMenuTextFix {
  row: PhoneMenuTextRow;
  changes: string[];
  fixed: boolean;
  blocked: string | null;
}

const toHex = (n: number): string =>
  Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');

const blendToward = (from: string, target: 'white' | 'black', amount: number): string => {
  const [r, g, b] = channels(from).map((v) => v * 255);
  const goal = target === 'white' ? 255 : 0;
  const mix = (v: number) => v + (goal - v) * amount;
  return `#${toHex(mix(r))}${toHex(mix(g))}${toHex(mix(b))}`;
};

/** خطوات الإصلاح: 20 خطوة × 5٪ = تغطية كاملة من اللون لحد الأبيض/الأسود. */
export const FIX_STEPS = 20;
export const FIX_STEP_SHARE = 1 / FIX_STEPS;

/**
 * إصلاح صف: الحجم لأصغر حجم مقروء، واللون بيتحرك ناحية الأبيض أو الأسود
 * (اللي بيدي تباين أعلى) بخطوات ثابتة لحد ما يوصل الحد المطلوب.
 * اللون المقفول (علامة تجارية) مابيتغيّرش — بيترجع blocked بسببه.
 */
export function fixPhoneMenuText(row: PhoneMenuTextRow): PhoneMenuTextFix {
  const check = checkPhoneMenuText(row);
  const changes: string[] = [];
  let fixedRow: PhoneMenuTextRow = { ...row };

  if (!check.sizeOk) {
    fixedRow = { ...fixedRow, fontSizePx: MIN_READABLE_PX };
    changes.push(`font size ${row.fontSizePx}px -> ${MIN_READABLE_PX}px`);
  }

  const required = requiredContrast(fixedRow.fontSizePx, fixedRow.bold === true);
  if (contrastRatio(fixedRow.color, fixedRow.background) < required) {
    if (row.lockedColor === true) {
      return {
        row: fixedRow,
        changes,
        fixed: false,
        blocked: `text colour is locked and the contrast is below ${required}:1`,
      };
    }
    const background = assertHex(fixedRow.background, 'background colour');
    const toWhite = contrastRatio('#ffffff', background);
    const toBlack = contrastRatio('#000000', background);
    const target: 'white' | 'black' = toWhite >= toBlack ? 'white' : 'black';
    let solved: string | null = null;
    for (let step = 1; step <= FIX_STEPS; step++) {
      const candidate = blendToward(fixedRow.color, target, step * FIX_STEP_SHARE);
      if (contrastRatio(candidate, background) >= required) {
        solved = candidate;
        break;
      }
    }
    if (solved === null) {
      return {
        row: fixedRow,
        changes,
        fixed: false,
        blocked: `no reachable colour meets ${required}:1 on this background`,
      };
    }
    changes.push(`text colour ${fixedRow.color} -> ${solved}`);
    fixedRow = { ...fixedRow, color: solved };
  }

  const after = checkPhoneMenuText(fixedRow);
  return { row: fixedRow, changes, fixed: after.ok, blocked: null };
}

export interface PhoneMenuLegibilityResult {
  mode: 'flag' | 'fix';
  checked: number;
  flagged: PhoneMenuTextCheck[];
  fixed: { id: string; changes: string[]; row: PhoneMenuTextRow }[];
  stillFailing: { id: string; reason: string }[];
  clean: boolean;
  accepted: boolean;
  reasons: string[];
}

/** يقرأ الصفوف من الـadapter ويعلّم أو يصلّح. */
export function runPhoneMenuLegibility(
  adapter: PhoneMenuLegibilityAdapter,
  options: { mode?: 'flag' | 'fix' } = {}
): PhoneMenuLegibilityResult {
  if (!adapter || typeof adapter !== 'object' || typeof adapter.rows !== 'function') {
    throw new Error('phone menu adapter is required');
  }
  const mode = options.mode ?? 'flag';
  if (mode !== 'flag' && mode !== 'fix') {
    throw new Error(`unknown legibility mode: ${String(mode)}`);
  }
  const rows = adapter.rows();
  if (!Array.isArray(rows)) {
    throw new Error('adapter rows must be a list');
  }

  const flagged: PhoneMenuTextCheck[] = [];
  const fixed: { id: string; changes: string[]; row: PhoneMenuTextRow }[] = [];
  const stillFailing: { id: string; reason: string }[] = [];
  const seen = new Set<string>();

  for (const row of rows) {
    const check = checkPhoneMenuText(row);
    if (seen.has(check.id)) {
      throw new Error(`duplicate phone menu row id: ${check.id}`);
    }
    seen.add(check.id);
    if (check.ok) continue;
    if (mode === 'flag') {
      flagged.push(check);
      continue;
    }
    const attempt = fixPhoneMenuText(row);
    if (attempt.fixed) {
      fixed.push({ id: check.id, changes: attempt.changes, row: attempt.row });
    } else {
      stillFailing.push({
        id: check.id,
        reason: attempt.blocked ?? 'could not be fixed',
      });
    }
  }

  const reasons: string[] = [];
  if (rows.length === 0) reasons.push('no rows from the adapter');
  if (flagged.length > 0) reasons.push(`${flagged.length} row(s) flagged`);
  if (fixed.length > 0) reasons.push(`${fixed.length} row(s) fixed`);
  if (stillFailing.length > 0) reasons.push(`${stillFailing.length} row(s) still failing`);

  return {
    mode,
    checked: rows.length,
    flagged,
    fixed,
    stillFailing,
    clean: flagged.length === 0 && stillFailing.length === 0,
    accepted:
      rows.length > 0 &&
      (mode === 'flag' ? flagged.length === 0 : stillFailing.length === 0),
    reasons,
  };
}
