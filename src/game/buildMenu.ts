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
    `القسم ده فيه ${ids.length} مبنى من ${totalAll} في القائمة كلها: ${unlocked} مفتوح و${locked} مقفل بالمستوى، والمقفل ظاهر مش مخفي وزرّه مقفول لحد ما توصل لمستواه.`,
    'المفتوح بيظهر الأول وبعده المقفل، وفتح قسم مقفل كله للفرجة والمعلومات بس — ما بيفتحش البناء.',
    'كل بطاقة بتسمي سبب واحد بالأولوية: قفل المستوى الأول، وبعده ذهب الخزينة، وبعده الخامات الناقصة — فلو الذهب والخامات ناقصين معًا البطاقة بتسمي الذهب، وبطاقة الخامات تحتها بتوضح الناقص.',
    `دلوقتي ذهب خزينتك ${Math.floor(gold)}، وجاهز بذهبك وخاماتك ${readyNow} مبنى في القسم ده، وذهب الخزينة لوحده مش مكفي ${goldShort}، والخامات ناقصة لـ${materialShort}.`,
    'اختيار المبنى ما بيخصمش حاجة: الخصم بيحصل عند الوضع الناجح على الأرض بالسعر المعروض وقتها، والسعر بيتحرك مع أسعار خامات المبنى فممكن يختلف عن لحظة الاختيار.',
    'ذهب الخزينة لوحده مش آخر كلمة: عند الوضع التمويل بييجي من الخزينة وبعدها صمام قصر الشعب وبعده الاستصناع لو مؤهل، فالمبنى اللي ذهبك مش مكفيه لوحده لسه قابل للاختيار، ولو التمويل كله مش مكفي الوضع بيترفض بسببه من غير خصم.',
    level < 2 && !isDeveloper
      ? 'في المستوى 1 الخامات مش شرط بناء وبطاقة الخامات للشرح بس؛ من المستوى 2 لازم الخامات تكون في مخزنك فعلًا وبتتخصم عند الوضع، والضغط على مبنى خاماته ناقصة بيفتح حلولها بدل ما يختاره.'
      : 'الخامات شرط بناء من المستوى 2: لازم تكون في مخزنك فعلًا وبتتخصم عند الوضع، والضغط على مبنى خاماته ناقصة بيفتح حلولها بدل ما يختاره.',
    'جاهزية البطاقة مش ضمان وضع: الأرض لازم تكون مملوكة وفاضية على قد حجم المبنى، والصخري للمناجم، والممرات وقاعدة حجز المزرعة والبحر بيحكموا القطعة، والرفض بييجي بسببه عند المحاولة.',
    'عدد العمال على البطاقة احتياج تشغيل مش شرط بناء: المبنى بيتبني وبيشتغل على قد طاقمه المعيّن فعلًا.',
    'زر «؟» بيفتح معلومات المبنى قبل الشراء وشغال حتى لو مقفل أو مش مكفي، وما بيختارش ولا بيصرف.',
    'بعد الوضع الناجح المبنى بيفضل في إيدك عشان تكرره، والإلغاء من علامة الإلغاء الكبيرة فوق.',
    'الكباري تحت القائمة ذهبها من خزينتك بس من غير تمويل، وبتتبني في أي مكان فاضي يابس أو بحر وبتتصل بالكوبري المجاور، وزرّها بيقفل لو ذهبك مش مكفي سعرها المعروض.',
  ];

  return {
    category, level, gold,
    total: ids.length, totalAll,
    unlocked, locked, readyNow, goldShort, materialShort, bothShort,
    linesAr,
  };
}
