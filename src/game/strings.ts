import { formatGoldAmountAr, formatSilverAr } from './silver';
import {
  adjacentSeasCountAr,
  citizensCountAr, daysCountAr, daysOrFractionCountAr, hoursCountAr,
  hoursObjectCountAr, marriagesDoneCountAr, minutesCountAr,
  minutesObjectCountAr, newbornsCountAr, provincesCountAr,
  secondsRemainingCountAr, sinceDaysCountAr, soulsCountAr,
  soulsObjectCountAr,
  stepsCountAr, unitsObjectCountAr, workersCountAr,
  workersObjectCountAr,
} from './countNounAr';
import type {
  ResourceKey,
  ShortageReason,
  ThemeCategory,
  ThemeId,
  TradedResourceKey,
} from './types';

export const STRINGS = {
  appName: 'نور الشعب',
  dayLabel: (day: number) => `اليوم ${day}`,
  goldLabel: 'الذهب',
  foodTotalLabel: 'إجمالي الطعام',
  populationLabel: 'السكان',
  satisfactionLabel: 'الرضا',
  reputationLabel: 'السمعة',
  bourseButton: 'البورصة',
  settingsButton: 'الإعدادات',
  level2ReadyBanner: 'ترقية للمستوى 2',
  level3ReadyBanner: 'إنجاز المستوى 2',
  levelTitles: {
    1: 'المستوى 1: البداية',
    2: 'المستوى 2: أول مدينة',
  } as Record<1 | 2, string>,

  // B71 — dynamic entry / loading screen (فريق التصميم). Every number
  // interpolated here arrives from deriveEntryScene over real state;
  // copy never invents a figure.
  entry: {
    tagline: 'مملكة تُبنى بالعدل… وتكبر بشعبها',
    stageSave: 'نقرأ سجل مملكتك…',
    stageGenesis: 'نُهيّئ أرض مملكتك الأولى…',
    stageAbsence: 'نحسب غيبتك عند عودتك…',
    stageWorld: 'نرفع رايات المدينة…',
    readyLine: 'المملكة جاهزة لاستقبالك',
    returningTitle: (kingdomName: string | null) =>
      kingdomName ? `عادت ${kingdomName}` : 'مملكتك بانتظارك',
    rulerLine: (rulerName: string | null) =>
      rulerName ? `بقيادة ${rulerName}` : '',
    awayDays: (days: number) =>
      days === 1 ? 'غيبتك اتحسبت عن يوم مملكة لما رجعت' : `غيبتك اتحسبت عن ${sinceDaysCountAr(days)} مملكة لما رجعت`,
    awayBirths: (n: number) => `وُلد ${newbornsCountAr(n)}`,
    awayMarriages: (n: number) => marriagesDoneCountAr(n),
    awayGold: (n: number) => `متاجر شعبك ربحت ${formatGoldAmountAr(n)}`,
    // V3.1928: amount after a verb takes the oblique dual
    // («ازداد شعبك 2 نسمتين», not «نسمتان»).
    awayPopGrew: (n: number) => `ازداد شعبك ${soulsObjectCountAr(n)}`,
    awayPopShrank: (n: number) => `نقص شعبك ${soulsObjectCountAr(n)}`,
    populationLine: (n: number) => `شعبك: ${soulsCountAr(n)}`,
    // V3.1944: name the provinces like the panel does
    // («ولاياتك: 2 ولايتان», not a bare «مقاطعاتك: 2»).
    provincesLine: (n: number) =>
      n > 0 ? `ولاياتك: ${provincesCountAr(n)}` : 'لا ولايات بعد — الأرض بانتظار أول ولاية',
    goldLine: (n: number) => `خزانتك: ${n} ذهب`,
    satisfactionLine: (n: number) => `رضا شعبك: ${n}%`,
    dayLine: (gameDay: number, month: number) =>
      `اليوم ${gameDay} من عهدك · الشهر ${month}`,
    newTitle: 'أرضٌ تنتظر ملكها',
    newInvite:
      'ابنِ ووظّف وأطعِم شعبك — فالمدن المجاورة تراقب،\nوالشعوب تهاجر إلى الملك الأعدل.',
    newGrant: (gold: number) => `منحة التأسيس في خزانتك: ${gold} ذهب`,
    newFounders: (n: number) => `${n} من المؤسسين نزلوا أرضك وينتظرون أمرك`,
    enterReturning: 'لقد عدت',
    enterNew: 'ملك جديد',
    enterGuest: 'ضيف',
    newKingNote: 'حسابك يحفظ مملكتك باسمك ويعرّفك لبقية الملوك',
    guestBlurb:
      'الضيف يحكم مملكة كاملة على هذا الجهاز:\nبناء واقتصاد ومواطنون وحفظ تلقائي هنا.\nالحساب المسجل وحده يفتح أبواب العالم بين الممالك:',
    locksTitle: 'يحتاج حسابًا مسجلًا',
    guestFreeNote: 'باقي اللعب مفتوح للضيف على هذا الجهاز،\nما عدا ما يحتاج حسابًا أو مستوى أعلى.',
    locks: {
      cloud_save: {
        label: 'الحفظ في حسابك',
        reason: 'مملكتك تُحفظ باسمك، وتُفتح على جهاز آخر',
      },
      world_market: {
        label: 'السوق العالمي',
        reason: 'البيع والشراء مع ممالك الملوك الآخرين',
      },
      embassies: {
        label: 'السفارات والاتفاقات',
        reason: 'اتفاقات مع ممالك حقيقية بشروط ورسوم معلنة',
      },
      visas: {
        label: 'تأشيرات المواطنين',
        reason: 'انتقال مواطنيك إلى ممالك أخرى وبالعكس',
      },
      world_bourse: {
        label: 'بورصة العالم',
        reason: 'آخر سعر عالم محفوظ بس',
      },
      world_map: {
        label: 'خريطة العالم والجيران',
        reason: 'مملكتك تظهر على الخريطة المشتركة باسمك',
      },
    } as Record<
      string,
      { label: string; reason: string }
    >,
  },

  // Owner amendment 2026-12-05 21:26 — the World Market panel header:
  // one plain sentence saying what it is and how it differs from the
  // city-market BUILDING and from the bourse. Verified against the
  // real code: listings are cross-kingdom (net/worldMarket.ts — seller
  // kingdoms, 5% world-palace fee, 0% + 20% buyer discount for embassy
  // allies), while grand_market is a building that sells the five raw
  // foods to your own citizens (foodChannel.ts) and the bourse trades
  // your warehouse stock at the day's prices (BoursePanel).
  // V3.766: under-12-words law (owner 2026-12-17) — Instinct read
  // the old ~35-word explainer live on V3.759. Cap + fee stay named.
  worldMarketExplainer:
    'مفتوح بين الممالك، غير سوق المدينة والبورصة.\nإيداع 75 ذهب / 240 بضاعة يوميًا، عمولة 5%.',

  categories: {
    food: 'الغذاء والزراعة',
    mines: 'المناجم والموارد',
    industry: 'البناء والصناعة',
    trade: 'الاستثمار والتجارة',
    welfare: 'الرفاهية والمجتمع',
  } as Record<ThemeCategory, string>,

  resources: {
    fish: 'السمك',
    crops: 'الخضروات',
    wheat: 'القمح',
    flour: 'الدقيق',
    fruit: 'الفواكه',
    dates: 'التمر',
    honey: 'العسل',
    tea: 'الشاي',
    wool: 'الصوف',
    brick: 'الطوب',
    glass: 'الزجاج',
    coal: 'الفحم',
    steel: 'الصلب',
    rubber: 'المطاط',
    gears: 'التروس',
    lamb: 'لحم الغنم',
    beef: 'لحم البقر',
    bread: 'الخبز',
    wood: 'الخشب',
    water: 'المياه',
    stone: 'الحجر',
    iron: 'الحديد',
    copper: 'النحاس',
    goldOre: 'خام الذهب',
    gem: 'الأحجار الكريمة',
    tools: 'الأدوات',
    jewelry: 'المجوهرات',
    oil: 'البترول',
    cotton: 'القطن',
    // Chain Step 3, chain-plan element 4 (flax): the bourse ticker and
    // the advisor name the second fiber by its own name.
    flax: 'الكتان',
    cloth: 'القماش',
    clothes: 'الملابس',
    // Chain Step 3, chain-plan element 5 (leather → shoes): the hide
    // is the pasture's byproduct, leather the tannery's craft, shoes
    // what the citizen wears.
    hide: 'الجلد الخام',
    leather: 'الجلد المدبوغ',
    shoes: 'الأحذية',
    seeds: 'بذور القمح',
  } as Record<ResourceKey, string>,

  themes: {
    palace: {
      name: 'قصر الحاكم',
      summary: 'قلب المملكة ومقر الحكم ومنطلق الحراس. لا يمكن هدمه.',
    },
    diamond_shop: {
      name: 'صندوق الماس',
      summary: 'بيت حزم المظهر؛ الماس رصيد وجائزة بس.',
    },
    signal_tower: {
      name: 'برج الإشارة',
      summary: 'برج بجانب القصر، انقره للسفارات والعالم. لا يُهدم.',
    },
    wheat_farm: {
      name: 'مزرعة قمح',
      summary: 'تنتج 3 قمح كل 90 ثانية بـ1 مياه، للطاحونة أو المخزن.',
    },
    farm: {
      name: 'مزرعة خضروات',
      summary: 'تنتج 3 خضروات كل 90 ثانية وتستهلك 1 مياه.',
    },
    orchard: {
      name: 'بستان فواكه',
      summary: 'ينتج 3 فواكه كل 150 ثانية ويزيد تنوع الطعام.',
    },
    palm_grove: {
      name: 'بستان نخيل',
      summary: 'ينتج 3 تمر كل 180 ثانية بـ1 مياه، للمحل ليأكله المواطنون.',
    },
    apiary: {
      name: 'منحل',
      summary: 'يحوّل 1 فاكهة إلى 2 عسل كل 180 ثانية، للمحل.',
    },
    tea_farm: {
      name: 'مزرعة شاي',
      summary: 'تنتج 3 شاي كل 180 ثانية بـ2 مياه، للمقهى مشروبًا.',
    },
    sheep_pasture: {
      name: 'مرعى أغنام الصوف',
      summary: 'يأكل 1 محاصيل وينتج 3 صوف كل 180 ثانية، للنسّاج.',
    },
    brick_kiln: {
      name: 'فرن الطوب',
      summary: 'يحرق 2 حجر وماء وينتج 3 طوب كل 180 ثانية، للبيوت.',
    },
    coal_mine: {
      name: 'منجم فحم',
      summary: 'يستخرج 2 فحم كل 180 ثانية من صخر، للصلب. الخشب أبطأ.',
    },
    rubber_grove: {
      name: 'بستان المطاط',
      summary: 'يجمع 2 مطاط كل 240 ثانية بـ2 مياه، للأحذية. الجلد بديل.',
    },
    gear_workshop: {
      name: 'ورشة التروس',
      summary: 'تخرط 1 صلب و1 نحاس إلى 3 تروس كل 240 ثانية.',
    },
    steel_furnace: {
      name: 'فرن الصلب',
      summary: 'يصهر 1 حديد و1 فحم إلى 2 صلب كل 240 ثانية.',
    },
    glass_furnace: {
      name: 'فرن الزجاج',
      summary: 'يصهر حجرًا بوقود خشب إلى 2 زجاج كل 210 ثوانٍ، للنوافذ.',
    },
    pasture: {
      name: 'مرعى',
      summary: 'ينتج 2 لحوم كل 120 ثانية ويستهلك 1 خضروات.',
    },
    sea: {
      name: 'بحر صيد',
      summary: 'ينتج 2 سمك كل 60 ثانية ويمنح ترفيهاً للبيوت المجاورة.',
    },
    well: {
      name: 'بئر ماء',
      summary: 'ينتج 3 مياه كل 45 ثانية دون الحاجة لعمال.',
    },
    bakery: {
      name: 'مخبز',
      summary: 'يخبز 1 دقيق و1 مياه إلى 2 خبز كل 60 ثانية.',
    },
    mill: {
      name: 'طاحونة',
      summary: 'تطحن 2 قمح إلى 2 دقيق كل 75 ثانية، للمخابز.',
    },
    restaurant: {
      name: 'مطعم',
      summary: 'يطبخ 1 خبز+1 لحم+1 مياه: 2 وجبة كل 60 ثانية.',
    },
    cafe: {
      name: 'مقهى',
      summary: 'يُحضّر 1 خضروات و1 مياه إلى 2 مشروب كل 45 ثانية.',
    },
    cotton_farm: {
      name: 'مزرعة قطن',
      summary: 'تنتج 3 قطن كل 90 ثانية بمياه المملكة، لورش النسيج.',
    },
    flax_farm: {
      name: 'مزرعة كتان',
      summary: 'تنتج 3 كتان كل 75 ثانية بالمياه، أسرع وأرخص من القطن.',
    },
    weaver: {
      name: 'ورشة نسيج',
      summary: 'ينسج عامل 2 قطن إلى 2 قماش كل 75 ثانية، للملابس.',
    },
    clothing_factory: {
      name: 'مصنع ملابس',
      summary: 'يخيط عامل 2 قماش إلى 2 ملابس كل 90 ثانية.',
    },
    // Chain Step 3, chain-plan element 5 (leather → shoes): the tannery
    // tans the pasture's byproduct hide into leather; the shoe workshop
    // is the clothing factory's twin craft.
    tannery: {
      name: 'الدباغة',
      summary: 'يدبغ 2 جلد خام وماء إلى 2 مدبوغ كل 90 ثانية.',
    },
    shoe_workshop: {
      name: 'ورشة أحذية',
      summary: 'يصنع عامل 2 جلد مدبوغ إلى 2 حذاء كل 90 ثانية.',
    },
    // Chain Step 3, chain-plan element 6 (iron/tools): the smith works
    // metal only, the carpenter wood only — the summaries say exactly
    // what THEMES/CHAIN_RECIPES do.
    blacksmith: {
      name: 'ورشة الحدّاد',
      summary: 'عاملان: 1 حديد إلى 2 أداة كل 120 ثانية، بلا خشب.',
    },
    carpenter: {
      name: 'المنجرة',
      summary: 'عامل: 2 خشب إلى 1 أداة كل 100 ثانية، بلا حديد.',
    },
    clothing_shop: {
      name: 'محل ملابس',
      summary: 'يبيع ملابس المواطنين ببائع شغال، والشراء شهريًا.',
    },
    forest: {
      name: 'غابة أخشاب',
      summary: 'تنتج 2 خشب كل 75 ثانية وتحتاج عاملاً واحداً.',
    },
    quarry: {
      name: 'محجر حجر',
      summary: 'ينتج 2 حجر كل 100 ثانية للبناء والصناعة.',
    },
    iron_mine: {
      name: 'منجم حديد',
      summary: 'ينتج 2 حديد كل 140 ثانية. يُبنى على الأرض الصخرية فقط.',
    },
    copper_mine: {
      name: 'منجم نحاس',
      summary: 'ينتج 2 نحاس كل 150 ثانية. يُبنى على الأرض الصخرية فقط.',
    },
    gold_mine: {
      name: 'منجم ذهب',
      summary: 'ينتج 1 خام ذهب كل 200 ثانية، على صخر فقط.',
    },
    gem_mine: {
      name: 'منجم أحجار كريمة',
      summary: 'ينتج 1 أحجار كريمة كل 260 ثانية، على صخر فقط.',
    },
    oil_well: {
      name: 'بئر بترول',
      summary: 'ينتج 2 بترول كل 180 ثانية ويُباع بسعر مرتفع في البورصة.',
    },
    house: {
      name: 'بيت',
      summary: 'يؤوي 5 من السكان في نصف قطعة أرض.',
    },
    warehouse_bldg: {
      name: 'مخزن المدينة',
      summary: 'مخزن 40 كيلو/80 لتر، يخدم محلات صاحبه وقت النقص.\nما بيرفعش سعة المركزي 3000 وحدة لكل خامة.',
    },
    workshop: {
      name: 'ورشة',
      summary: 'تحوّل 1 حديد+1 خشب إلى 2 أدوات كل 150 ثانية.',
    },
    jeweler: {
      name: 'صائغ مجوهرات',
      summary: '1 خام ذهب+1 حجر كريم: 1 مجوهرات كل 240 ثانية.',
    },
    shop: {
      name: 'محل تجاري',
      summary: 'وسيط 20 كيلو/40 لتر، بهامش، لكل سلعة وزن وحجم.',
    },
    grand_market: {
      name: 'سوق المدينة',
      summary: 'وهو شغال بطاقمه يرفع بيعك +10% ويمنح +15 نقطة ترفيه.',
    },
    trade_office: {
      name: 'مكتب تجارة',
      summary: 'وهو شغال بطاقمه يخفض أسعار شرائك بالبورصة 5%.',
    },
    hotel: {
      name: 'فندق',
      summary: 'يستقبل الأثرياء للإقامة وهو شغال بطاقمه، دخلهم من مشترياتهم.',
    },
    mosque: {
      name: 'مسجد',
      summary: 'مسجد واحد يمنح +30 نقطة حياة يومية ضمن سقفها، بلا تكرار.',
    },
    theater: {
      name: 'مسرح',
      summary: 'يمنح +30 نقطة ترفيه وهو شغال بعاملين.',
    },
    garden: {
      name: 'حديقة عامة',
      summary: 'متنفس هادئ يستريح فيه السكان والأطفال في يومهم.',
    },
    lamp_post: {
      name: 'عمود نور',
      summary: 'ينور شارعه بالليل وهو شغال، بنور دافئ هادئ.',
    },
    clinic: {
      name: 'عيادة',
      summary: 'تعالج المرضى بدواء وطبيب مقابل رسوم، وترفع صحة السكان كل شهر.',
    },
    school: {
      name: 'مدرسة',
      summary: 'تعلّم أطفال 6-13 سنة بمعلم شهريًا، ترفع الذكاء والمهارة والسمعة.',
    },
    cemetery: {
      name: 'مقبرة',
      summary: 'وقف لدفن الموتى: 30 قبرًا، لكل متوفى قبر باسمه.',
    },
  } as Record<ThemeId, { name: string; summary: string }>,

  footprint: {
    full: 'قطعة أرض كاملة',
    half: 'نصف قطعة أرض',
  },

  buildDock: {
    title: 'قائمة البناء',
    cancelBuild: 'إلغاء البناء',
    activeHint: (themeName: string, kind: 'blue' | 'yellow' | null = 'blue') =>
      kind === 'yellow' ? `انقر علامة صفراء لشراء وبناء ${themeName}`
      : kind === 'blue' ? `انقر علامة زرقاء لوضع ${themeName}`
      : 'مفيش علامة متاحة دلوقتي',
    goldUnit: 'ذهب',
    workersNeeded: (n: number) => (n === 0 ? 'بدون عمال' : n === 1 ? 'عامل واحد' : n === 2 ? 'عاملان' : `${n} عمال`),
    rockyOnlyTag: 'أرض صخرية فقط',
    level2LockedCat: 'تُفتح في المستوى 2',
    // V3.252: a locked building stays visible with its lock reason,
    // named separately from gold/material shortage so the player
    // knows whether to level up, save gold, or gather materials.
    lockedAtLevel: (n: number) => `مقفل — يُفتح في المستوى ${n}`,
    notEnoughGoldFor: (n: number) => `ذهب الخزينة مش مكفي لوحده — محتاج ${n} ذهب\nوالتمويل بيتحسب عند الوضع`,
    materialsShort: 'مواد ناقصة — اضغط عشان تشوف الحلول',
    flyToRocky: 'أقرب أرض صخرية',
    flyToProducer: (resName: string) => `اذهب لإنتاج ${resName}`,
    selectProducer: (themeName: string) => `ابنِ ${themeName}`,
    noRockyFound: 'لا توجد أرض صخرية قريبة حالياً',
  },

  inspector: {
    tabInfo: 'المملكة',
    tabBourse: 'البورصة',
    cubeTitle: (row: number, col: number) => `أرض (صف ${row + 1}، عمود ${col + 1})`,
    closeSelection: 'العودة للملخص',
    ownedSand: 'أرض مملوكة',
    ownedSandHint: 'اختر مبنى من قائمة البناء لوضعه هنا.',
    rockyBadge: 'أرض صخرية — صالحة للمناجم',
    neutralSand: 'صحراء محايدة',
    neutralAdjacentHint: 'ملاصقة لأرضك ويمكنك شراؤها لتوسيع المملكة.',
    neutralFarHint: 'توسّع نحو الأراضي المجاورة أولاً للوصول إلى هذه المنطقة.',
    buyCubeAction: (cost: number) => `شراء الأرض (${cost} ذهب)`,
    // V3.1002: beside the buy price, declare the price is a
    // distance calculation, not supply/demand (landView law).
    distancePriceNote: (dist: number) =>
      `حساب مسافة عن القصر: ${stepsCountAr(dist)}، مش عرض وطلب`,
    notEnoughGold: 'الذهب غير كافٍ',
    villageTitle: (name: string) => `قرية مستقلة — ${name}`,
    villageDesc:
      'تنضم هذه القرية لمملكتك مجاناً وطوعاً عند مجاورتها لأرضك\nوبقاء السمعة 55 من 100 أو أكثر\nليومين كاملين.',
    villageProgress: (days: number, required: number) =>
      `تقدم الانضمام الطوعي: ${daysCountAr(days)} من ${sinceDaysCountAr(required)}`,
    villageNeedAdjacent: 'وسّع أرضك حتى تلامس هذه القرية لبدء كسب ولائها.',
    villageNeedRep: 'ارفع سمعتك إلى 55 من 100 على الأقل\nلكسب ولاء القرية.',
    palaceTitle: 'قصر الحاكم',
    palaceTerritory: 'مساحة المملكة',
    palaceCubesUnit: 'قطعة أرض',
    palaceVillagesJoined: 'القرى المنضمة طوعاً',
    palaceNonDemolishable: 'معلم دائم لا يمكن هدمه.',
    slotPrimary: 'النصف الأول',
    slotSecondary: 'النصف الثاني',
    emptyHalf: 'مساحة فارغة — يمكن إضافة مبنى آخر في النصف الفاضي بجانبه.',
    cycleLabel: 'دورة الإنتاج',
    secondsRemaining: (s: number) => secondsRemainingCountAr(Math.max(1, Math.ceil(s))),
    // Production-cycle truth (owner play 2026-12-05 22:23): a stopped
    // cycle says so — no live countdown on a building whose operating
    // conditions are unmet.
    cycleStopped: 'متوقف',
    operatingConditions: 'يجب تحقيق شروط التشغيل',
    // V3.1953: name the output units like the building-info sibling
    // («ينتج 2 وحدتين سمك», not a bare «ينتج 2 سمك»).
    outputPerCycle: (amount: number, resourceName: string) =>
      `ينتج ${unitsObjectCountAr(amount)} ${resourceName} في كل دورة`,
    houseCapacityLabel: (cap: number) => `يؤوي ${cap} من السكان`,
    // V3.1984: name the adjacent seas with their counted form
    // («2 بحران مجاوران»), not a fixed singular («2 مجاور»).
    seaAdjacencyBonus: (pct: number, neighbors: number) =>
      neighbors > 0
        ? `مكافأة تجاور البحار: +${pct}% (${adjacentSeasCountAr(neighbors)})`
        : 'ضع بحراً مجاوراً لزيادة إنتاج السمك +25% لكل بحر.',
    seaEntertainmentNote: 'يمنح +25 نقطة ترفيه عند مجاورته لبيت.',
    unstaffedBadge: 'لا يوجد عمال',
    // Chain Step 3, element 0 (meat split): the pasture's herd is the
    // player's visible choice — the kind cooked, the price the bourse
    // pays, and the herd on the ground are one fact.
    pastureHerdLabel: (animalAr: string) => `القطيع: ${animalAr}`,
    pastureSheep: 'أغنام — لحم غنم',
    pastureCattle: 'أبقار — لحم بقر',
    pastureConvertToCattle: 'تحويل القطيع إلى أبقار',
    pastureConvertToSheep: 'تحويل القطيع إلى أغنام',
    pastureConvertCost: 'التحويل يعيد دورة الإنتاج الحالية إلى الصفر (القطيع القديم يرحل).',
    unstaffedDetail: 'الإنتاج متوقف لعدم توفر عدد كافٍ من السكان للعمل.',
    shortages: {
      no_water: 'الإنتاج 0 — لا توجد مياه كافية في مخزن المملكة.',
      no_crops: 'الإنتاج 0 — لا توجد خضروات كافية في مخزن المملكة.',
      no_wheat: 'الإنتاج 0 — لا يوجد قمح كافٍ في مخزن الطاحونة.',
      no_seeds: 'الإنتاج 0 — لا بذور قمح عند الفلاح؛\nيشتريها من أقرب محل.',
      no_flour: 'الإنتاج 0 — لا يوجد دقيق كافٍ في مخزن المخبز.',
      no_bread_protein: 'الإنتاج 0 — يتطلب 1 خبز و 1 لحم\n(غنم أو بقر) في مخزن المملكة.',
      no_iron_wood: 'الإنتاج 0 — يتطلب 1 حديد و 1 خشب\nفي مخزن المملكة.',
      no_gold_gem: 'الإنتاج 0 — يتطلب 1 خام ذهب و 1 أحجار كريمة.',
      no_surplus_food: 'متوقف مؤقتاً — لا يوجد فائض طعام فوق حاجة السكان.',
      loss_making: 'متوقف بقرار صاحبه — سعر المدخلات أعلى من قيمة\nالمنتج الآن، ويستأنف حين يعود الهامش.',
    } as Record<Exclude<ShortageReason, null>, string>,
    demolish: 'هدم (لا يُسترد ثمن البناء — مخزون المبنى يعود\nإلى مخزن المملكة)',
  },

  people: {
    summaryTitle: 'أحوال الشعب',
    housingRatio: (pop: number, cap: number) =>
      `السكان ${citizensCountAr(pop)} / السعة ${citizensCountAr(cap)}`,
    workersRatio: (employed: number, needed: number) =>
      `العمال: ${workersCountAr(employed)} من ${workersObjectCountAr(needed)}`,
    hungerWarning: 'تنبيه جوع اليوم: الرضا محدد بحد أقصى 30 حتى يتوفر الطعام.',
    needsFood: 'الغذاء (45%) — من احتياجات المواطنين اليومية',
    needsWater: 'المياه (20%)',
    needsHousing: 'السكن (20%)',
    needsEntertainment: 'الترفيه والرفاهية (15%)',
    entertainmentSea: 'بحر مجاور لبيت (+25 نقطة)',
    entertainmentShop: 'محل أو سوق مدينة (+15 نقطة)',
    entertainmentTheater: 'مسرح (+30 نقطة)',
    entertainmentMosque: 'وجود مسجد قائم (+30 نقطة)',
    entertainmentVariety: 'تنوع الطعام (+15 نقطة)',
    entertainmentCafe: 'مقهى (+10 نقطة)',
    entertainmentRestaurant: 'مطعم (+15 نقطة)',
    growthHintHigh: 'الرضا مرتفع: ستصل عائلات جديدة عند توفر سكن فارغ.',
    growthHintLow: 'الرضا منخفض: قد تغادر عائلات مع بداية اليوم الجديد.',
    growthHintLevel1Floor: 'حماية المستوى 1: لا ينخفض السكان عن 5.',
    reputationHint: 'متوسط بطيء للرضا يعكس مكانة حكمك.',
    schoolActiveHint: 'المدرسة تعلّم الأطفال شهرياً وتسرّع نمو السمعة بمقدار 1.5 ضعف.',
    clinicActiveHint: 'العيادة تعالج المرضى وتقلل خسارة السكان للنص.',
    dayRolloverHint: (secondsLeft: number) =>
      `نهاية اليوم بعد ${formatClock(secondsLeft)}`,
  },

  objectives: {
    title: 'الأهداف',
    rewardTag: (gold: number) => `+${gold} ذهب`,
    completedLabel: 'مكتمل',
    items: {
      build_sea: 'ابنِ بحراً',
      build_farm: 'ابنِ مزرعة',
      // Tier 4 (D1): the target is LEVEL_1_FOOD_TARGET (150) — the
      // label must say the real number (truth law).
      hold_30_food: 'اجمع 150 وحدة طعام',
      reach_60_satisfaction: 'ارفع الرضا إلى 60',
      reach_25_pop: 'اوصل ل25 مواطن',
      own_15_cubes: 'امتلك 15 أرض',
      hold_200_gold: 'امتلك 200 ذهب',
      build_cemetery: 'ابنِ مقبرة',
    } as Record<string, string>,
  },

  bourse: {
    title: 'البورصة',
    subtitle: 'أسعار مملكتك بتتحرك بصفقاتك: الصغيرة تتراكم ضغطًا لخطوة نصف\nفضة. البيع نحو 70% من الشراء.',
    subtitleWorld: 'ده آخر سعر عالم محفوظ. البيع نحو 70% من الشراء.',
    lockedHint: 'تُفتح البورصة عند الوصول إلى المستوى 2.',
    grandMarketActive: 'سوق المدينة مفعّل: أسعار البيع +10%',
    tradeOfficeActive: 'مكتب التجارة مفعّل: أسعار الشراء -5%',
    buyPrice: 'شراء',
    sellPrice: 'بيع',
    inStock: 'المخزون',
    buyAction: 'شراء',
    sellAction: 'بيع',
    maxLabel: 'الكل',
    defaultTicker:
      'البورصة: الأسواق مستقرة اليوم — تابع حركة الأسعار مع\nكل يوم جديد.',
    tickerUp: (resource: TradedResourceKey, pct: number) =>
      `البورصة: ارتفع سعر ${STRINGS.resources[resource]} بنسبة ${pct}% اليوم`,
    tickerDown: (resource: TradedResourceKey, pct: number) =>
      `البورصة: انخفض سعر ${STRINGS.resources[resource]} بنسبة ${pct}% اليوم`,
    tickerFlat: (resource: TradedResourceKey) =>
      `البورصة: استقر سعر ${STRINGS.resources[resource]} دون تغير كبير اليوم`,
    tickerVillageJoined: (villageName: string) =>
      `انضمت قرية ${villageName} إلى مملكتك طوعاً وأصبح أهلها جزءاً من شعبك`,
    // Mega-audit Tier 6 (F5): the bourse remembers 7 days — volume is
    // shown, the 7-day move is shown, and the advisor's §7.4 advice
    // speaks only from the engine's own anchor (base price) with its
    // honesty note attached.
    volumeLine: (bought: number, sold: number) =>
      `تداول اليوم: شراء ${unitsObjectCountAr(bought)} · بيع ${unitsObjectCountAr(sold)}`,
    sevenDayLabel: 'خلال ٧ أيام',
    adviceBuy: (resource: TradedResourceKey, pctBelowBase: number) =>
      `نصيحة البورصة: ${STRINGS.resources[resource]} أرخص من قيمته الأساسية بنحو ${pctBelowBase}\n٪ — اشتري أو خزّن،\nومتِبِعش دلوقتي`,
    adviceSell: (resource: TradedResourceKey, pctAboveBase: number) =>
      `نصيحة البورصة: ${STRINGS.resources[resource]} أغلى من قيمته الأساسية بنحو ${pctAboveBase}\n٪ والمخزون بيزيد — بِع دلوقتي قبل ما السعر\nينزل`,
    adviceUrgentSell: (resource: TradedResourceKey) =>
      `نصيحة البورصة: مخزون ${STRINGS.resources[resource]} بيزيد من ثلاثة أيام وسعره\nبينزل — بِع على دفعات ومتستناش`,
    adviceHonesty:
      'بصراحة: النصيحة دي مبنية على رجوع السعر لقيمته الأساسية\nخلال ٧ أيام. حركة السوق اليومية ممكن توصل ±٧٪،\nفمفيش نصيحة أدق من كده تتصدق.',
  },

  // «السوق يعضّ بالدفتر»: the market-story / forensic log (4-ج) and the
  // scarcity band state (12-أ). Every line below is composed from
  // measured engine values at the moment of the event — the log is the
  // market explaining itself from the ledger, never a story generator.
  marketStory: {
    title: 'ليه الأسعار اتحركت؟',
    empty: 'لسه مفيش أحداث كبيرة. لما سعر يتحرك جامد أو\nسلعة تقل، السبب هيتكتب هنا.',
    coverLabel: (days: number) => `التغطية: ${daysOrFractionCountAr(days)}`,
    // V3.1584: name both prices in gold and silver — jewelry
    // starts at 220 silver, so the raw count hid the gold part.
    priceMoveUp: (resource: TradedResourceKey, from: number, to: number, pct: number) =>
      `${STRINGS.resources[resource]} +${pct}٪:\n${formatSilverAr(from)} ← ${formatSilverAr(to)}`,
    priceMoveDown: (resource: TradedResourceKey, from: number, to: number, pct: number) =>
      `${STRINGS.resources[resource]} ${pct}٪:\n${formatSilverAr(from)} ← ${formatSilverAr(to)}`,
    scarcity: (resource: TradedResourceKey, coverDays: number) =>
      `${STRINGS.resources[resource]} قليل: مخزون السوق يكفي ${daysOrFractionCountAr(coverDays)} بس`,
    illiquid: (ownerName: string) =>
      `عمل ${ownerName} فلوسه ضيقة: مش مكفية أجوره وشغله الجاي`,
    insolvent: (ownerName: string) =>
      `عمل ${ownerName} بيخسر من ثلاثة أيام — هيتباع لسداد ديونه`,
    liquidated: (ownerName: string, saleTotal: number, debtsPaid: number) =>
      `اتّباع عمل ${ownerName} : المخزون بـ${formatGoldAmountAr(saleTotal)}،\nوالأجور المتأخرة اتدفعت الأول (${formatGoldAmountAr(debtsPaid)})`,
  },

  // Mega-audit Tier 6 (conversation SEED): lines composed from real
  // state by conversations.ts. Openers carry the fact (with its real
  // numbers); replies vary by the LISTENER's real traits (a generous
  // listener answers helpfully, a sly one evasively); closers follow
  // the conversation's real effect on the pair's bond.
  conversations: {
    title: 'دفتر المحادثات',
    empty: 'لا محادثات بعد — يتحدث الناس عند الاجتماع.',
    topicLabels: {
      prices: 'حديث السوق',
      vacancy_job: 'فرصة عمل',
      vacancy_home: 'سكن شاغر',
      health: 'سؤال عن الصحة',
      king: 'حديث عن الملك',
      work: 'حديث العمل',
      memory: 'حديث الذكريات',
      need: 'حاجة تشغله',
      prior: 'عِبرة من التجربة',
      smalltalk: 'حديث عابر',
    } as Record<string, string>,
    openers: {
      // V3.1585: name the talked-about price in gold and silver —
      // jewelry starts at 220 silver and gems at 120, so the raw
      // count hid the gold part from the player reading the book.
      pricesUp: (resourceAr: string, price: number, pct: number) =>
        `سمعت أن سعر ${resourceAr} ارتفع إلى ${formatSilverAr(price)}\nزاد ${pct}٪ عن قيمته الأساسية.`,
      pricesDown: (resourceAr: string, price: number, pct: number) =>
        `سمعت أن سعر ${resourceAr} انخفض إلى ${formatSilverAr(price)}\nنقص ${pct}٪ عن قيمته الأساسية.`,
      vacancyJob: (themeAr: string) =>
        `يوجد مكان عمل شاغر في ${themeAr} لم يُشغَل بعد\n— والباحثون عن عمل كثر.`,
      vacancyHome: () =>
        'توجد بيوت شاغرة في المملكة،\nوبعض الأسر ما زالت تنتظر دورها في السكن.',
      health: (diseaseAr: string) =>
        `أمرّ بأيام صعبة — أصابني ${diseaseAr} ولم أتعافَ بعد.`,
      kingPositive: () =>
        'بصراحة، أنا راضٍ عن حال المملكة هذه الأيام —\nالأمور تمشي في طريقها.',
      kingNegative: () =>
        'بصراحة، حال المملكة لا يعجبني — الأمور أصعب مما\nينبغي أن تكون.',
      workSkilled: (themeAr: string, level: number) =>
        `أعمل في ${themeAr} منذ زمن،\nومهارتي فيها بلغت ${level} من ١٠٠ — الخبرة تفرق\nفعلاً.`,
      workLearning: (themeAr: string) =>
        `أعمل في ${themeAr} — ما زلت أتعلم أساسيات المهنة\nيوماً بعد يوم.`,
      workJobless: () =>
        'ما زلت أبحث عن عمل — كل يوم بلا\nشغل أثقل من الذي قبله.',
    },
    replies: {
      prices: {
        helpful: 'سأخبر أهل بيتي — الأسعار تهم كل بيت في المملكة.',
        plain: 'السوق هكذا دائماً: يوم فوق ويوم تحت.',
        evasive: 'لا أحب الخوض في الأسعار… كل واحد وحظه.',
      },
      vacancy_job: {
        helpful: 'سأدلّ من يبحث عن عمل على هذا المكان —\nالخبر النافع لا يُحبس.',
        plain: 'أتمنى أن يجد المكان من يشغله.',
        evasive: 'وما دخلي أنا؟ ليتني أملك واسطة لنفسي أولاً.',
      },
      vacancy_home: {
        helpful: 'سأخبر الأسرة التي تنتظر في طابور الإسكان.',
        plain: 'السكن نعمة — من يسكن يستقر قلبه.',
        evasive: 'بيوت شاغرة وناس تنتظر… تعبت من هذا الكلام.',
      },
      health: {
        helpful: 'سلامتك قبل كل شيء — لو احتجت أي شيء فبابي مفتوح.',
        plain: 'شفاك الله — الراحة نصف العلاج.',
        evasive: 'كلنا تعبانون في هذه الأيام… الله يعين الجميع.',
      },
      king: {
        helpful: 'الكلام الصادق عن الحال يصلح المملكة أكثر من المدح.',
        plain: 'الله يصلح الحال للجميع.',
        evasive: 'اخفض صوتك قليلاً… هذه مواضيع لا تُقال بصوت عالٍ.',
      },
      work: {
        helpful: 'المهارة بالممارسة تسرّع الإنتاج بس، مش ترقية.',
        plain: 'العمل رزق وعبادة في آن واحد.',
        evasive: 'أنا أعمل ما يُطلب مني فقط، لا أكثر.',
      },
    } as Record<string, { helpful: string; plain: string; evasive: string }>,
    closers: {
      warm: 'حديثك يريح القلب — سررت بلقائك.',
      neutral: 'إلى اللقاء إذن، ودمت بخير.',
      cold: '…حسناً، لكل واحد رأيه في النهاية.',
    },
  },

  toasts: {
    // Mega-audit Tier 3 anti-cheat: shown when a hand-edited save is
    // rejected at load. Plain player language — no technical terms.
    saveTamperedNotice:
      'لقينا تعديل مش مظبوط في ملف الحفظ،\nفلم نقبله حفاظًا على عدل اللعبة — بدأت مملكة\nجديدة، ونسخة من الملف محفوظة للمراجعة.',
    newFamilies: 'وصلت عائلات جديدة',
    familiesLeft: 'غادرت عائلات بسبب سوء الأحوال',
    hungerOccurred: 'أرفف الغذاء لا تكفي — الشعب يعاني من الجوع؛\nافتح المستشار لترى الحلقة المكسورة وسببها',
    // Tier 4 (D1): the founding lesson — the buffer is visible in the
    // stores, its days are computed from the real endowment.
    foundingMission: (days: number) =>
      `بدأت مملكتك بمخزون طعام يكفي نحو ${daysCountAr(days)} —\nمهمتك الأولى: ابنِ مصدر طعام (مزرعة أو بحر) قبل\nأن ينفد.`,
    objectiveCompleted: (label: string, reward: number) =>
      reward > 0
        ? `تم إنجاز الهدف: ${label} (+${reward} ذهب)`
        : `تم إنجاز الهدف: ${label}`,
    villageJoined: (name: string) =>
      `انضمت قرية ${name} إلى مملكتك طوعاً! (+2 بيت مجاناً)`,
    level2Unlocked: 'تهانينا! فُتح المستوى 2: أول مدينة — اضغط على الترقية للتفاصيل',
    level2Completed: 'أنجزت أهداف المستوى 2! اضغط على الإنجاز للتفاصيل',
    cubePurchased: 'تم شراء أرض جديدة وتوسيع حدود المملكة',
    notEnoughGold: 'لا يوجد ذهب كافٍ لإتمام هذه العملية',
    notEnoughMaterials: 'المواد المطلوبة للبناء غير كافية في مخزن المملكة',
    rockyRequired: 'هذا المنجم يُبنى على الأرض الصخرية فقط',
    invalidPlacement: 'لا يمكن وضع هذا المبنى في هذا الموقع',
    // Dynamic land+build: finer refusal names than S7's set — a
    // village, a far plot, bank land and a second palace are four
    // different facts, and the toast must say which one.
    levelLocked: (level: number) => `هذا المبنى يفتح في المستوى ${level}`,
    palaceExists: 'القصر موجود بالفعل — لا يُبنى قصر ثانٍ',
    occupiedPlacement: 'هذا الموقع مشغول بمبنى آخر',
    notOwnedPlacement: 'هذه الأرض ليست ملكك بعد — اشترِها ثم ابنِ عليها',
    notOwnedVillage: 'هذه قرية مستقلة تنضم طوعاً — لا تُشترى ولا يُبنى عليها',
    notOwnedFar: 'هذه الأرض بعيدة عن حدود مملكتك — اشترِ الأراضي المجاورة أولاً',
    bankOwnedPlacement: 'هذه الأرض ملك للبنك — لا يمكن البناء عليها',
    privateOwnedPlacement: 'هذه الأرض ملك خاص لأحد المواطنين — لا يمكن البناء عليها',
    landAndBuildPurchased: (themeName: string, total: number) =>
      `تم شراء الأرض وبناء ${themeName} بمبلغ ${formatGoldAmountAr(total)}`,
    // First-session fix S7: every placement refusal names its true reason.
    placementLevelLocked: (level: number) =>
      `هذا المبنى مقفل حتى المستوى ${level}`,
    placementOccupied: 'هذا الموقع مشغول بمبنى آخر',
    placementNotOwned: 'هذه الأرض ليست من أرضك بعد',
    placementPrivateOwned: 'هذه الأرض مملوكة لأحد المواطنين',
    // First-session fix S1: water is a founding necessity, not a surprise.
    // V3.373: a covered buffer has no finite day count — the founding
    // well's production covers drinking, so waterDays is Infinity and
    // the toast printed the technical word «Infinity» on the player's
    // first screen. null = covered by production, said in plain words.
    // V3.769: under-12-words law (owner 2026-12-17) — was 45-47
    // words on the first screen; buffers + covered wording kept.
    foundingMissionWithWater: (foodDays: number | null, waterDays: number | null) =>
      `مملكتك جاهزة. ${foodDays === null ? 'إنتاج الطعام مغطي' : `الطعام نحو ${daysCountAr(foodDays)}`}، ${waterDays === null ? 'إنتاج البئر مغطي' : `الماء نحو ${daysCountAr(waterDays)}`}.`,
    // V3.1354: stored water with no standing well reaches
    // nobody however many days the arithmetic claims.
    lockedWaterWarning:
      'مفيش بئر — الماء المخزن ما يوصلش للناس.\nابنِ بئراً حتى لا يعطش الشعب.',
    waterShortageWarning: (days: number) =>
      days < 1
        ? 'الماء المتبقي، شرب وإنتاج معًا، يكفي أقل من يوم!\nابنِ بئراً الآن حتى لا يعطش الشعب.'
        : `الماء المتبقي، شرب وإنتاج معًا، يكفي نحو ${days === 1 ? 'يوم واحد' : daysCountAr(days)}\nفقط — ابنِ بئراً قبل أن يعطش الشعب.`,
    // First-session fix S8: the food-days guidance is re-issued, with the
    // new figure, when population growth materially shrinks it.
    foodGuideUpdate: (days: number) =>
      `كبر شعبك وتغيّر الحساب: مخزون الطعام الحالي يكفي نحو\n${daysCountAr(days)} فقط بالمعدل الجديد — ابنِ مصدر طعام\nإضافياً.`,
  },

  modals: {
    close: 'إغلاق',
    continuePlay: 'متابعة الحكم',
    awayTitle: 'بينما كنت غائباً',
    awaySubtitle: (durationText: string) =>
      `مملكتك اتحسبت لما رجعت عن ${durationText}.`,
    awayCappedNote: '(الحد الأقصى لفترة الغياب المحسوبة هو 90 يوماً في المملكة)',
    awayShopGold: 'ذهب من المحلات والمطاعم',
    awayResources: 'الموارد المنتجة',
    awayNoResources: 'لم تُنتج موارد إضافية أثناء الغياب.',
    awayPopulationChange: 'تغير السكان',
    awayBiggestMove: 'أكبر حركة في البورصة',
    awayNoMove: 'لم تتغير الأسعار خلال فترة الغياب.',
    level2Title: 'تهانينا! وصلت إلى المستوى 2',
    level2Subtitle: 'أول مدينة',
    level2Body:
      'أثبتّ جدارتك في بناء الأساس! أصبحت الآن متاحة لك\nجميع فئات البناء: المناجم والصناعة والتجارة والرفاهية وسوق البورصة\nلتنمية مدينتك.',
    level2Unlocks: [
      'المناجم والمحاجر والغابات لإنتاج الخشب والحجر والمعادن',
      'المخابز والبساتين والمطاعم والمقاهي والورش',
      'المسجد والمسرح والمدرسة والعيادة والحديقة العامة',
      'البورصة وسوق المدينة ومكتب التجارة',
    ],
    level3Title: 'أنجزت أهداف المستوى 2!',
    level3Subtitle: 'لا أهداف رئيسية فوق المستوى 2',
    level3Body:
      'ازدهرت أول مدينة لك!\nرقمك وخبرتك يكملان بعدها.\nالفصل الثالث عند المستوى 3.\nمفيش مبنى فوق المستوى 2.\nواصل تطوير مملكتك.',
    settingsTitle: 'الإعدادات',
    soundLabel: 'المؤثرات الصوتية',
    soundOn: 'مفعّلة',
    soundOff: 'مكتومة',
    soundMuteAction: 'اكتمها',
    soundUnmuteAction: 'شغّلها',
    newGameTitle: 'بدء لعبة جديدة',
    newGameDesc: 'هيتحذف تقدمك المحفوظ، وتبدأ من جديد\nبـ750 ذهب.',
    newGameButton: 'لعبة جديدة',
    newGameConfirmPrompt: 'متأكد؟ المملكة الحالية هتتمسح.\nالحفظ الذهبي يفضل زي ما هو.',
    newGameConfirmYes: 'نعم، ابدأ من جديد',
    newGameConfirmCancel: 'تراجع',
    goldenTitle: 'الحفظ الذهبي',
    goldenDesc: 'نقطة رجوع آمنة لمملكتك.\nالحفظ العادي ما يمسّهاش أبدًا.',
    goldenNone: 'لا يوجد حفظ ذهبي بعد.',
    goldenKindManual: 'تثبيت يدوي',
    goldenKindAuto: 'حفظ شهري لوحده',
    goldenDayLabel: 'يوم المملكة',
    goldenRealDateLabel: 'تاريخ الحفظ الحقيقي',
    goldenPinButton: 'ثبّت الحالة الحالية كحفظ ذهبي',
    goldenRestoreButton: 'استعادة الحفظ الذهبي',
    goldenRestoreConfirmPrompt:
      'الرجوع هيمسح تقدمك بعد الحفظ ده.\nمتأكد؟',
    goldenRestoreConfirmYes: 'نعم، استعد الحفظ الذهبي',
    goldenRestoreDone: 'تمت استعادة الحفظ الذهبي',
    goldenRestoreWriteFailed:
      'الرجوع ما حصلش، ومملكتك زي ما هي.\nفضّي مساحة وحاول تاني.',
    goldenTampered: 'الحفظ الذهبي تالف، والرجوع مقفول.',
  },

  mobile: {
    inspectorButton: 'التفاصيل والأهداف',
    bourseButton: 'البورصة',
  },

  world3d: {
    recenterMap: 'العودة للمملكة',
    zoomIn: 'تقريب',
    zoomOut: 'تبعيد',
    webglFallbackTitle: 'تعذر تشغيل العرض ثلاثي الأبعاد',
    webglFallbackBody:
      'يبدو أن متصفحك لا يدعم العرض ثلاثي الأبعاد حالياً.\nلا يزال بإمكانك متابعة حالة مملكتك والأهداف والبورصة من\nالقوائم الجانبية.',
  },
};

/**
 * Mega-audit Tier 5 (B9): the ONE name-fallback for player-facing labels.
 * Registries are complete today, so every current id resolves to its
 * Arabic name and behaviour is unchanged — but if a future id ever
 * reaches the UI before its Arabic name, the player sees a neutral
 * Arabic word, never the raw English enum (the pattern was previously
 * copy-pasted as `?? id` in at least five places).
 */
export type NameFallbackKind = 'theme' | 'objective' | 'resource';

const NAME_FALLBACK_AR: Record<NameFallbackKind, string> = {
  theme: 'مبنى',
  objective: 'هدف',
  resource: 'مورد',
};

export function nameOrFallbackAr(
  name: string | undefined,
  kind: NameFallbackKind
): string {
  return name ?? NAME_FALLBACK_AR[kind];
}

/**
 * Causes-UI sandbox (Chain-4 defect ع-8): display-layer translation
 * for engine text that embeds raw theme ids in «» quotes — the Mizan
 * profession-unemployment detector speaks «bakery» because its module
 * is purity-barred from importing this text layer. Replace every
 * exact «<themeId>» token with the theme's Arabic name; unknown ids
 * and unquoted text pass through untouched, so the helper can only
 * ever translate, never invent.
 */
export function translateQuotedThemeIds(textAr: string): string {
  let out = textAr;
  for (const [id, theme] of Object.entries(STRINGS.themes)) {
    const quoted = `«${id}»`;
    if (out.includes(quoted)) {
      out = out.split(quoted).join(`«${theme.name}»`);
    }
  }
  return out;
}

export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatDurationArabic(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  if (hours > 0 && minutes > 0) {
    return `${hoursCountAr(hours)} و ${minutesCountAr(minutes)}`;
  }
  if (hours > 0) {
    return hoursCountAr(hours);
  }
  return minutesCountAr(Math.max(1, minutes));
}

/** V3.1848: duration as a verb object («غبت 2 دقيقتين» /
 *  «غبت 2 ساعتين») — oblique dual, unlike the nominative
 *  formatDurationArabic used after a noun. */
export function formatDurationObjectArabic(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  if (hours > 0 && minutes > 0) {
    return `${hoursObjectCountAr(hours)} و ${minutesObjectCountAr(minutes)}`;
  }
  if (hours > 0) {
    return hoursObjectCountAr(hours);
  }
  return minutesObjectCountAr(Math.max(1, minutes));
}
