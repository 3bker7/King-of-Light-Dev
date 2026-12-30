// V3.487 detail-text slice 5: lines split under 12 words.
// V3.322 — build menu building/lock/reason honesty. One view the
// build dock renders at the top of every open category, declaring
// what the menu actually does and its limits: locked buildings stay
// visible with their unlock level and cannot be selected, the card
// names one reason in priority order (level lock, then treasury
// gold, then materials), selecting spends nothing (the charge is
// the derived cost at placement, funded treasury -> palace valve
// -> istisna, so a gold-short card stays selectable and the
// placement verdict refuses with its reason when funding cannot
// cover), materials bind only from level 2, menu readiness is not
// a placement guarantee (owned/free/rocky/corridor/reserve law
// still judges the plot), the «؟» info card never selects or
// spends, and bridges are gold-only, any terrain (V3.394). No numbers or build
// logic changed; the dock gold gate now matches the placement
// funding law it previously defeated.
import { CATEGORY_ORDER, CATEGORY_THEMES, THEMES } from './constants';
import { resolveLevelGate } from './developerMode';
import { derivedBuildCost } from './pricing';
import { checkMaterialCosts } from './production';
import {
  buildingsCountAr, buildingsObjectCountAr,
} from './countNounAr';
import { formatGoldAmountAr } from './silver';
import type { PriceMap, ThemeCategory, Warehouse } from './types';

export interface BuildMenuLockReasonView {
  category: ThemeCategory;
  level: 1 | 2;
  gold: number;
  /** Buildings in the open category / across all five categories. */
  total: number;
  totalAll: number;
  unlocked: number;
  locked: number;
  /** Unlocked, treasury gold covers, materials cover. */
  readyNow: number;
  /** Unlocked but treasury gold alone is below the derived cost. */
  goldShort: number;
  /** Unlocked but warehouse materials are short (level 2+ only). */
  materialShort: number;
  bothShort: number;
  linesAr: string[];
}

export function buildMenuLockReasonView(input: {
  category: ThemeCategory;
  level: 1 | 2;
  isDeveloper?: boolean;
  gold: number;
  warehouse: Warehouse;
  prices: PriceMap;
}): BuildMenuLockReasonView {
  const { category, level, gold, warehouse, prices } = input;
  const isDeveloper = input.isDeveloper ?? false;
  const ids = CATEGORY_THEMES[category];
  let unlocked = 0;
  let locked = 0;
  let readyNow = 0;
  let goldShort = 0;
  let materialShort = 0;
  let bothShort = 0;
  for (const id of ids) {
    const def = THEMES[id];
    if (!resolveLevelGate(def.unlockLevel, level, isDeveloper).open) {
      locked++;
      continue;
    }
    unlocked++;
    const hasGold = gold >= derivedBuildCost(id, prices);
    const matOk = checkMaterialCosts(warehouse, id, level).ok;
    if (hasGold && matOk) readyNow++;
    if (!hasGold) goldShort++;
    if (!matOk) materialShort++;
    if (!hasGold && !matOk) bothShort++;
  }
  const totalAll = CATEGORY_ORDER.reduce(
    (sum, cat) => sum + CATEGORY_THEMES[cat].length, 0);

  const linesAr: string[] = [
    `القسم: ${buildingsCountAr(ids.length)} من ${buildingsObjectCountAr(totalAll)}.`,
    `المفتوح ${buildingsCountAr(unlocked)} · المقفل بالمستوى ${buildingsCountAr(locked)}.`,
    'المقفل ظاهر مش مخفي، زرّه لمستواه.',
    'المفتوح أولًا، وبعده المقفل.',
    'فتح قسم مقفل للفرجة والمعلومات بس.',
    'سبب الرفض واحد: مستوى، ذهب، خامات.',
    'نقص الذهب والخامات: الذهب أولًا.',
    'بطاقة الخامات تحتها توضح الناقص.',
    `ذهبك ${formatGoldAmountAr(gold)} · جاهز ${buildingsCountAr(readyNow)}.`,
    `ناقص ذهب لـ${buildingsObjectCountAr(goldShort)} · خامات لـ${buildingsObjectCountAr(materialShort)}.`,
    'اختيار المبنى ما بيخصمش حاجة.',
    'الخصم عند الوضع الناجح فقط.',
    'السعر وقت الوضع، وبيتحرك بالخامات.',
    'الدفع: خزينتك، قصر الشعب، بنك الشعب.',
    'نقص ذهبك وحده ما يقفلش الاختيار.',
    'نقص التمويل كله: رفض بلا خصم.',
    ...(level < 2 && !isDeveloper
      ? [
          'في المستوى 1 الخامات مش شرط.',
          'بطاقة الخامات للشرح بس دلوقتي.',
          'من المستوى 2: خامات بالمخزن شرط.',
          'ضغط الناقص يفتح حلول الخامات.',
        ]
      : [
          'الخامات شرط بناء من المستوى 2.',
          'لازم تكون في مخزنك فعلًا.',
          'ضغط الناقص يفتح حلول الخامات.',
        ]),
    'البطاقة الجاهزة لا تضمن مكانًا.',
    'الأرض مملوكة وفاضية على قد المبنى.',
    'الصخري للمناجم، والبحر والممرات تحكم.',
    'الأرض المحفوظة للمزرعة تمنع البناء.',
    'العمال احتياج تشغيل مش شرط بناء.',
    'التشغيل على قد الطاقم المعيّن.',
    'زر «؟» معلومات قبل الشراء.',
    'شغال مقفلًا أو ناقصًا، بلا صرف.',
    'بعد الوضع يفضل المبنى للتكرار.',
    'الإلغاء من العلامة الكبيرة فوق.',
    'الكباري ذهبها من خزينتك بس.',
    'أي مكان فاضي: يابس أو بحر.',
    'تتصل بالكوبري المجاور تلقائيًا.',
    'الزر يقفل لو الذهب ناقص.',
  ];

  return {
    category, level, gold,
    total: ids.length, totalAll,
    unlocked, locked, readyNow, goldShort, materialShort, bothShort,
    linesAr,
  };
}

// V3.2510 Instinct live V3.2506: cancelling
// placement dumped the player on the bare scene —
// arming had closed the sheet, so the tutorial fell
// back to «افتح الغذاء» (step 1) instead of the card.
// Cancel returns to the cancelled theme's own
// category sheet; a bridge returns to the sheet it
// was armed from (bridge cards live in every sheet);
// nothing armed / unknown with no armed sheet
// invents no sheet.
export function buildCancelReturnCategory(input: {
  theme?: string | null;
  bridge?: boolean;
  armedCategory?: ThemeCategory | null;
}): ThemeCategory | null {
  if (input.theme)
    return THEMES[input.theme as keyof typeof THEMES]
      ?.category ?? input.armedCategory ?? null;
  if (input.bridge) return input.armedCategory ?? null;
  return null;
}
