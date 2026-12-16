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
    stageAbsence: 'نحسب ما جرى في غيابك…',
    stageWorld: 'نرفع رايات المدينة…',
    readyLine: 'المملكة جاهزة لاستقبالك',
    returningTitle: (kingdomName: string | null) =>
      kingdomName ? `عادت ${kingdomName}` : 'مملكتك بانتظارك',
    rulerLine: (rulerName: string | null) =>
      rulerName ? `بقيادة ${rulerName}` : '',
    awayDays: (days: number) =>
      days === 1 ? 'مرّ يومٌ كامل في غيابك' : `مرّت ${days} أيام في غيابك`,
    awayBirths: (n: number) => `وُلد ${n} من المواليد الجدد`,
    awayMarriages: (n: number) => `تمّت ${n} من الزيجات`,
    awayGold: (n: number) => `متاجر شعبك ربحت ${n} ذهب`,
    awayPopGrew: (n: number) => `ازداد شعبك ${n} نسمة`,
    awayPopShrank: (n: number) => `نقص شعبك ${n} نسمة`,
    populationLine: (n: number) => `شعبك: ${n} نسمة`,
    provincesLine: (n: number) =>
      n > 0 ? `مقاطعاتك: ${n}` : 'لا مقاطعات بعد — الأرض بانتظار أول مقاطعة',
    goldLine: (n: number) => `خزانتك: ${n} ذهب`,
    satisfactionLine: (n: number) => `رضا شعبك: ${n}%`,
    dayLine: (gameDay: number, month: number) =>
      `اليوم ${gameDay} من عهدك · الشهر ${month}`,
    newTitle: 'أرضٌ تنتظر ملكها',
    newInvite:
      'ابنِ ووظّف وأطعِم شعبك — فالمدن المجاورة تراقب، والشعوب تهاجر إلى الملك الأعدل.',
    newGrant: (gold: number) => `منحة التأسيس في خزانتك: ${gold} ذهب`,
    newFounders: (n: number) => `${n} من المؤسسين نزلوا أرضك وينتظرون أمرك`,
    enterReturning: 'لقد عدت',
    enterNew: 'ملك جديد',
    enterGuest: 'ضيف',
    newKingNote: 'حسابك يحفظ مملكتك باسمك ويعرّفك لبقية الملوك',
    guestBlurb:
      'الضيف يحكم مملكة كاملة على هذا الجهاز: بناء واقتصاد ومواطنون وحفظ تلقائي هنا. الحساب المسجل وحده يفتح أبواب العالم بين الممالك:',
    locksTitle: 'يحتاج حسابًا مسجلًا',
    guestFreeNote: 'باقي اللعب مفتوح للضيف على هذا الجهاز، ما عدا ما يحتاج حسابًا أو مستوى أعلى.',
    locks: {
      cloud_save: {
        label: 'الحفظ السحابي',
        reason: 'مملكتك تُحفظ باسمك، وتُفتح على جهاز آخر بعد نجاح المزامنة',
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
        reason: 'تداول على مستوى العالم المشترك',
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
  worldMarketExplainer:
    'سوق مفتوح بين ممالك لاعبين حقيقيين، غير سوق المدينة وغير البورصة. تقدر تودع لحد 7500 فضة و240 وحدة بضاعة في اليوم بعمولة إيداع 5% لقصر الشعب، وتنشر عروضك وتشتري وتسحب وتحصّل. التسوية بالفضة، ورسم بيع قصر العالم 5% (0% وخصم 20% لحلفاء السفارات).',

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
      name: 'متجر الماس',
      summary: 'بيت الماس والتصاميم المستقل بجانب القصر: هنا تسكن حزم المظهر — تصفّحها حسب الحضارة أو حسب المبنى، عاينها في مملكتك، وخذ ما يعجبك. لا يمكن هدمه.',
    },
    signal_tower: {
      name: 'برج الإشارة',
      summary: 'برج جاهز بجانب القصر يعلوه ضوء أحمر يومض كل ثانية. انقره لفتح لوحة السفارات والعالم. لا يمكن هدمه.',
    },
    wheat_farm: {
      name: 'مزرعة قمح',
      summary: 'تنتج 3 قمح كل 90 ثانية وتستهلك 1 مياه. يبقى القمح في مخزن المزرعة حتى يحمله العمال إلى الطاحونة أو مخزن المملكة.',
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
      summary: 'ينتج 3 تمر كل 180 ثانية بسقيه 1 مياه، ويرحل التمر بحمل العمال إلى المحل الوسيط ليأكله المواطنون.',
    },
    apiary: {
      name: 'منحل',
      summary: 'يحوّل النحّال 1 فاكهة من البستان إلى 2 عسل كل 180 ثانية، ويرحل العسل بحمل العمال إلى المحل الوسيط ليأكله المواطنون.',
    },
    tea_farm: {
      name: 'مزرعة شاي',
      summary: 'تنتج 3 شاي كل 180 ثانية بسقيها 2 مياه، ويرحل الشاي بحمل العمال إلى المحل الوسيط ثم المقهى ليقدمه مشروبًا للمواطنين؛ مشروب المحاصيل بديل دائم.',
    },
    sheep_pasture: {
      name: 'مرعى أغنام الصوف',
      summary: 'يأكل القطيع 1 محاصيل وينتج 3 صوف كل 180 ثانية، ويرحل الصوف بحمل العمال إلى النسّاج ثالث أليافه بعد القطن والكتان ثم قماش وملابس يلبسها المواطنون.',
    },
    brick_kiln: {
      name: 'فرن الطوب',
      summary: 'يحرق 2 حجر مع ماء وينتج 3 طوب كل 180 ثانية، ويرحل بحمل العمال للمحل والمخزن لبناء بيوت المواطنين؛ الحجر والخشب والاستيراد الأغلى بدائل.',
    },
    coal_mine: {
      name: 'منجم فحم',
      summary: 'يستخرج 2 فحم كل 180 ثانية من أرض صخرية فقط، ويرحل بحمل العمال لفرن الصلب والمحل؛ الخشب وقود بديل أبطأ.',
    },
    rubber_grove: {
      name: 'بستان المطاط',
      summary: 'يجمع 2 مطاط كل 240 ثانية بسقيه 2 مياه، ويرحل بحمل العمال لورشة الأحذية نعالًا بديلة للجلد وللمحل؛ الجلد بديل دائم، ويمهد لإطارات العجل والعربيات.',
    },
    gear_workshop: {
      name: 'ورشة التروس',
      summary: 'تخرط 1 صلب مع 1 نحاس وتنتج 3 تروس كل 240 ثانية، وترحل للمحل والمنجرة فتصنع 3 أدوات بدل 1 من الخشب؛ الخشب والعمل اليدوي بدائل، وتمهد للمكن والعجل والعربيات.',
    },
    steel_furnace: {
      name: 'فرن الصلب',
      summary: 'يصهر 1 حديد مع 1 فحم وينتج 2 صلب كل 240 ثانية، ويرحل للمحل والحداد فيصنع 3 أدوات بدل 2 من الحديد؛ أدوات الحديد والخشب بدائل.',
    },
    glass_furnace: {
      name: 'فرن الزجاج',
      summary: 'يصهر حجرًا بوقود خشب وينتج 2 زجاج كل 210 ثوانٍ، ويرحل للمحل والمخزن لنوافذ بيوت المواطنين؛ البناء بلا زجاج أو الاستيراد الأغلى بديل.',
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
      summary: 'يخبز 1 دقيق + 1 مياه إلى 2 خبز كل 60 ثانية. يحتاج دقيقاً تصله من الطاحونة بحمل العمال.',
    },
    mill: {
      name: 'طاحونة',
      summary: 'تطحن 2 قمح إلى 2 دقيق كل 75 ثانية بطاحن واحد. يصلها القمح من مزارع القمح بحمل العمال، ويرحل دقيقها إلى المخابز.',
    },
    restaurant: {
      name: 'مطعم',
      summary: 'يطبخ الطبّاخ 1 خبز + 1 لحم + 1 مياه من مخزن المملكة إلى 2 وجبة كل 60 ثانية، ويأكل المواطنون الوجبات الحقيقية من مخزن المطعم — لا أطباق من الهواء.',
    },
    cafe: {
      name: 'مقهى',
      summary: 'يُحضّر 1 خضروات + 1 مياه من مخزن المملكة إلى 2 مشروب كل 45 ثانية، ويشرب المواطنون من مخزن المقهى الحقيقي.',
    },
    cotton_farm: {
      name: 'مزرعة قطن',
      summary: 'تنتج 3 قطن كل 90 ثانية بسقيها من مياه المملكة، ويرحل القطن على ظهور العمال إلى ورش النسيج.',
    },
    flax_farm: {
      name: 'مزرعة كتان',
      summary: 'تنتج 3 كتان كل 75 ثانية بسقيها من مياه المملكة — محصول أسرع وأرخص من القطن — ويرحل الكتان على ظهور العمال إلى ورش النسيج.',
    },
    weaver: {
      name: 'ورشة نسيج',
      summary: 'ينسج النسّاج (عامل واحد) على النول 2 قطن إلى 2 قماش كل 75 ثانية، ويرحل القماش إلى مصنع الملابس.',
    },
    clothing_factory: {
      name: 'مصنع ملابس',
      summary: 'يخيط الخيّاط (عامل واحد) 2 قماش إلى 2 ملابس كل 90 ثانية، وترحل الملابس إلى محلات الملابس ليبتاعها المواطنون.',
    },
    // Chain Step 3, chain-plan element 5 (leather → shoes): the tannery
    // tans the pasture's byproduct hide into leather; the shoe workshop
    // is the clothing factory's twin craft.
    tannery: {
      name: 'الدباغة',
      summary: 'يدبغ الدبّاغ (عامل واحد) 2 جلد خام وماء إلى 2 جلد مدبوغ كل 90 ثانية — الجلد يأتي من ذبح المرعى لا من العدم — ويرحل الجلد المدبوغ إلى ورش الأحذية.',
    },
    shoe_workshop: {
      name: 'ورشة أحذية',
      summary: 'يصنع صانع الأحذية (عامل واحد) 2 جلد مدبوغ إلى 2 حذاء كل 90 ثانية، وترحل الأحذية إلى محلات الملابس ليرتديها المواطنون.',
    },
    // Chain Step 3, chain-plan element 6 (iron/tools): the smith works
    // metal only, the carpenter wood only — the summaries say exactly
    // what THEMES/CHAIN_RECIPES do.
    blacksmith: {
      name: 'ورشة الحدّاد',
      summary: 'يطرق الحدّادان (عاملان) 1 حديد من مخزن المملكة إلى 2 أداة كل 120 ثانية — لا يلمس الخشب أبداً — وترحل الأدوات إلى مخزن المملكة، ويصون الحدّاد عدّة أماكن العمل كل شهر برسوم قانون الأسعار.',
    },
    carpenter: {
      name: 'المنجرة',
      summary: 'يصنع النجّار (عامل واحد) 2 خشب من مخزن المملكة إلى 1 أداة كل 100 ثانية — لا يلمس الحديد أبداً — وترحل الأدوات إلى مخزن المملكة، ويصون النجّار عدّة أماكن العمل كل شهر برسوم قانون الأسعار.',
    },
    clothing_shop: {
      name: 'محل ملابس',
      summary: 'يبيع التاجر الملابس اللي توصله من المصنع للمواطنين بفلوسهم، واللي يشتريه المواطن يلبسه فعلًا.',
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
      summary: 'ينتج 1 خام ذهب كل 200 ثانية. يُبنى على الأرض الصخرية فقط.',
    },
    gem_mine: {
      name: 'منجم أحجار كريمة',
      summary: 'ينتج 1 أحجار كريمة كل 260 ثانية. يُبنى على الأرض الصخرية فقط.',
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
      summary: 'مخزن سعته 40 كيلو/80 لتر، يخدم محلات صاحبه بس ويوزع عليها وقت النقص.',
    },
    workshop: {
      name: 'ورشة',
      summary: 'تحوّل 1 حديد + 1 خشب إلى 2 أدوات كل 150 ثانية.',
    },
    jeweler: {
      name: 'صائغ مجوهرات',
      summary: 'يحوّل 1 خام ذهب + 1 حجر كريم إلى 1 مجوهرات كل 240 ثانية.',
    },
    shop: {
      name: 'محل تجاري',
      summary: 'محل وسيط سعته 20 كيلو/40 لتر: يشتري ويبيع كل حاجة بهامش، ولكل سلعة وزن وحجم. لو امتلأ، ابنِ محل تاني أو مخزن يخدم محلاتك.',
    },
    grand_market: {
      name: 'سوق المدينة',
      summary: 'يرفع أسعار البيع في البورصة بنسبة +10% للمملكة ويمنح ترفيهاً (+15).',
    },
    trade_office: {
      name: 'مكتب تجارة',
      summary: 'يخفض أسعار الشراء في البورصة بنسبة 5%.',
    },
    hotel: {
      name: 'فندق',
      summary: 'يستقبل المواطنين الأثرياء للإقامة والترفيه — الدخل من مشتريات المواطنين.',
    },
    mosque: {
      name: 'مسجد',
      summary: 'وجود مسجد قائم واحد على الأقل يمنح +30 نقطة حياة يومية ضمن سقفها، مش لعدد الحضور ومش بتتكرر مع كل مسجد. الصلاة لمن يختارهم المحرك من المؤهلين وبسعة كل مسجد قائم.',
    },
    theater: {
      name: 'مسرح',
      summary: 'يمنح +30 ترفيهاً للمملكة ويحتاج عاملين.',
    },
    garden: {
      name: 'حديقة عامة',
      summary: 'متنفس هادئ يستريح فيه السكان والأطفال في يومهم.',
    },
    clinic: {
      name: 'عيادة',
      summary: 'تعالج المرضى بدواء من مخزونها وبطبيب مقابل رسوم، وترفع صحة السكان كل شهر، وتقلل خسارة السكان للنص وقت تراجع الأحوال.',
    },
    school: {
      name: 'مدرسة',
      summary: 'تعلّم الأطفال من 6 إلى 13 سنة شهرياً فترفع ذكاءهم ومهارتهم، وتسرّع نمو السمعة بمقدار 1.5 ضعف، ويزورها الأطفال.',
    },
    cemetery: {
      name: 'مقبرة',
      summary: 'أرض وقف لدفن موتى المملكة: 30 قبراً في القطعة الواحدة، لكل متوفى قبر باسمه من السجل الأبدي، ويزوره أهله وأحباؤه.',
    },
  } as Record<ThemeId, { name: string; summary: string }>,

  footprint: {
    full: 'قطعة أرض كاملة',
    half: 'نصف قطعة أرض',
  },

  buildDock: {
    title: 'قائمة البناء',
    cancelBuild: 'إلغاء البناء',
    activeHint: (themeName: string) => `الأداة في إيدك: انقر أرضًا صالحة لوضع ${themeName} — للإلغاء اضغط ✕ أو Escape`,
    goldUnit: 'ذهب',
    workersNeeded: (n: number) => (n === 0 ? 'بدون عمال' : n === 1 ? 'عامل واحد' : n === 2 ? 'عاملان' : `${n} عمال`),
    rockyOnlyTag: 'أرض صخرية فقط',
    level2LockedCat: 'تُفتح في المستوى 2',
    // V3.252: a locked building stays visible with its lock reason,
    // named separately from gold/material shortage so the player
    // knows whether to level up, save gold, or gather materials.
    lockedAtLevel: (n: number) => `مقفل — يُفتح في المستوى ${n}`,
    notEnoughGoldFor: (n: number) => `ذهب الخزينة مش مكفي لوحده — محتاج ${n} ذهب والتمويل بيتحسب عند الوضع`,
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
    distancePriceNote: (dist: number) =>
      `السعر يزداد مع البعد عن قصر الحاكم (المسافة: ${dist})`,
    notEnoughGold: 'الذهب غير كافٍ',
    villageTitle: (name: string) => `قرية مستقلة — ${name}`,
    villageDesc:
      'تنضم هذه القرية لمملكتك مجاناً وطوعاً عند مجاورتها لأرضك وبقاء السمعة 55 أو أكثر ليومين كاملين.',
    villageProgress: (days: number, required: number) =>
      `تقدم الانضمام الطوعي: ${days} / ${required} يوم`,
    villageNeedAdjacent: 'وسّع أرضك حتى تلامس هذه القرية لبدء كسب ولائها.',
    villageNeedRep: 'ارفع سمعتك إلى 55 على الأقل لكسب ولاء القرية.',
    palaceTitle: 'قصر الحاكم',
    palaceTerritory: 'مساحة المملكة',
    palaceCubesUnit: 'قطعة أرض',
    palaceVillagesJoined: 'القرى المنضمة طوعاً',
    palaceNonDemolishable: 'معلم دائم لا يمكن هدمه.',
    slotPrimary: 'النصف الأول',
    slotSecondary: 'النصف الثاني',
    emptyHalf: 'مساحة فارغة — يمكن إضافة مبنى آخر في النصف الفاضي بجانبه.',
    cycleLabel: 'دورة الإنتاج',
    secondsRemaining: (s: number) => `${Math.max(1, Math.ceil(s))} ثانية متبقية`,
    // Production-cycle truth (owner play 2026-12-05 22:23): a stopped
    // cycle says so — no live countdown on a building whose operating
    // conditions are unmet.
    cycleStopped: 'متوقف',
    operatingConditions: 'يجب تحقيق شروط التشغيل',
    outputPerCycle: (amount: number, resourceName: string) =>
      `ينتج ${amount} ${resourceName} في كل دورة`,
    houseCapacityLabel: (cap: number) => `يؤوي ${cap} من السكان`,
    seaAdjacencyBonus: (pct: number, neighbors: number) =>
      neighbors > 0
        ? `مكافأة تجاور البحار: +${pct}% (${neighbors} مجاور)`
        : 'ضع بحراً مجاوراً لزيادة إنتاج السمك +25% لكل بحر.',
    seaEntertainmentNote: 'يمنح +25 ترفيهاً عند مجاورته لبيت.',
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
      no_seeds: 'الإنتاج 0 — لا بذور قمح عند الفلاح؛ يشتريها من أقرب محل.',
      no_flour: 'الإنتاج 0 — لا يوجد دقيق كافٍ في مخزن المخبز.',
      no_bread_protein: 'الإنتاج 0 — يتطلب 1 خبز و 1 لحم (غنم أو بقر) في مخزن المملكة.',
      no_iron_wood: 'الإنتاج 0 — يتطلب 1 حديد و 1 خشب في مخزن المملكة.',
      no_gold_gem: 'الإنتاج 0 — يتطلب 1 خام ذهب و 1 أحجار كريمة.',
      no_surplus_food: 'متوقف مؤقتاً — لا يوجد فائض طعام فوق حاجة السكان.',
      loss_making: 'متوقف بقرار صاحبه — سعر المدخلات أعلى من قيمة المنتج الآن، ويستأنف حين يعود الهامش.',
    } as Record<Exclude<ShortageReason, null>, string>,
    demolish: 'هدم (لا يُسترد ثمن البناء — مخزون المبنى يعود إلى مخزن المملكة)',
  },

  people: {
    summaryTitle: 'أحوال الشعب',
    housingRatio: (pop: number, cap: number) => `${pop} / ${cap} سكن`,
    workersRatio: (employed: number, needed: number) =>
      `العمال: ${employed} / ${needed}`,
    hungerWarning: 'تنبيه جوع اليوم: الرضا محدد بحد أقصى 30 حتى يتوفر الطعام.',
    needsFood: 'الغذاء (45%) — من احتياجات المواطنين اليومية',
    needsWater: 'المياه (20%)',
    needsHousing: 'السكن (20%)',
    needsEntertainment: 'الترفيه والرفاهية (15%)',
    entertainmentSea: 'بحر مجاور لبيت (+25)',
    entertainmentShop: 'محل أو سوق مدينة (+15)',
    entertainmentTheater: 'مسرح (+30)',
    entertainmentMosque: 'وجود مسجد قائم (+30)',
    entertainmentVariety: 'تنوع الطعام (+15)',
    entertainmentCafe: 'مقهى (+10)',
    entertainmentRestaurant: 'مطعم (+15)',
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
    subtitle: 'أسعار مملكتك بتتحرك بصفقاتك كل يوم لعبة (ساعة حقيقية). البيع نحو 70% من الشراء.',
    subtitleWorld: 'ده آخر سعر عالم محفوظ. البيع نحو 70% من الشراء.',
    lockedHint: 'تُفتح البورصة عند الوصول إلى المستوى 2.',
    grandMarketActive: 'سوق المدينة مفعّل: أسعار البيع +10%',
    tradeOfficeActive: 'مكتب التجارة مفعّل: أسعار الشراء -5%',
    buyPrice: 'شراء (فضة)',
    sellPrice: 'بيع (فضة)',
    inStock: 'المخزون',
    buyAction: 'شراء',
    sellAction: 'بيع',
    maxLabel: 'الكل',
    defaultTicker:
      'البورصة: الأسواق مستقرة اليوم — تابع حركة الأسعار مع كل يوم جديد.',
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
      `تداول اليوم: شراء ${bought} · بيع ${sold}`,
    sevenDayLabel: 'خلال ٧ أيام',
    adviceBuy: (resource: TradedResourceKey, pctBelowBase: number) =>
      `نصيحة البورصة: ${STRINGS.resources[resource]} أرخص من قيمته الأساسية بنحو ${pctBelowBase}٪ — اشتري أو خزّن، ومتِبِعش دلوقتي`,
    adviceSell: (resource: TradedResourceKey, pctAboveBase: number) =>
      `نصيحة البورصة: ${STRINGS.resources[resource]} أغلى من قيمته الأساسية بنحو ${pctAboveBase}٪ والمخزون بيزيد — بِع دلوقتي قبل ما السعر ينزل`,
    adviceUrgentSell: (resource: TradedResourceKey) =>
      `نصيحة البورصة: مخزون ${STRINGS.resources[resource]} بيزيد من ثلاثة أيام وسعره بينزل — بِع على دفعات ومتستناش`,
    adviceHonesty:
      'بصراحة: النصيحة دي مبنية على رجوع السعر لقيمته الأساسية خلال ٧ أيام. حركة السوق اليومية ممكن توصل ±٧٪، فمفيش نصيحة أدق من كده تتصدق.',
  },

  // «السوق يعضّ بالدفتر»: the market-story / forensic log (4-ج) and the
  // scarcity band state (12-أ). Every line below is composed from
  // measured engine values at the moment of the event — the log is the
  // market explaining itself from the ledger, never a story generator.
  marketStory: {
    title: 'ليه الأسعار اتحركت؟',
    empty: 'لسه مفيش أحداث كبيرة. لما سعر يتحرك جامد أو سلعة تقل، السبب هيتكتب هنا.',
    coverLabel: (days: number) => `التغطية: ${days} يوم`,
    ceilingLabel: (mult: number) => `سقف الندرة: ×${mult}`,
    priceMoveUp: (resource: TradedResourceKey, from: number, to: number, pct: number) =>
      `قفز سعر ${STRINGS.resources[resource]} من ${from} إلى ${to} فضة (+${pct}٪)`,
    priceMoveDown: (resource: TradedResourceKey, from: number, to: number, pct: number) =>
      `هبط سعر ${STRINGS.resources[resource]} من ${from} إلى ${to} فضة (${pct}٪)`,
    scarcity: (resource: TradedResourceKey, coverDays: number, ceiling: number) =>
      `${STRINGS.resources[resource]} قليل: المخزون يكفي ${coverDays} يوم بس — أعلى سعر مسموح بقى ×${ceiling}`,
    illiquid: (ownerName: string) =>
      `عمل ${ownerName} فلوسه ضيقة: مش مكفية أجوره وشغله الجاي`,
    insolvent: (ownerName: string) =>
      `عمل ${ownerName} بيخسر من ثلاثة أيام — هيتباع لسداد ديونه`,
    liquidated: (ownerName: string, saleTotal: number, debtsPaid: number) =>
      `اتّباع عمل ${ownerName}: المخزون بـ${saleTotal} ذهب، والأجور المتأخرة اتدفعت الأول (${debtsPaid} ذهب)`,
  },

  // Mega-audit Tier 6 (conversation SEED): lines composed from real
  // state by conversations.ts. Openers carry the fact (with its real
  // numbers); replies vary by the LISTENER's real traits (a generous
  // listener answers helpfully, a sly one evasively); closers follow
  // the conversation's real effect on the pair's bond.
  conversations: {
    title: 'دفتر المحادثات',
    empty: 'لا محادثات مسجلة بعد — يتحدث الناس حين يجتمعون في عمل أو مجلس.',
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
      pricesUp: (resourceAr: string, price: number, pct: number) =>
        `سمعت أن سعر ${resourceAr} ارتفع إلى ${price} فضة — زاد ${pct}٪ عن قيمته الأساسية.`,
      pricesDown: (resourceAr: string, price: number, pct: number) =>
        `سمعت أن سعر ${resourceAr} انخفض إلى ${price} فضة — نقص ${pct}٪ عن قيمته الأساسية.`,
      vacancyJob: (themeAr: string) =>
        `يوجد مكان عمل شاغر في ${themeAr} لم يُشغَل بعد — والباحثون عن عمل كثر.`,
      vacancyHome: () =>
        'توجد بيوت شاغرة في المملكة، وبعض الأسر ما زالت تنتظر دورها في السكن.',
      health: (diseaseAr: string) =>
        `أمرّ بأيام صعبة — أصابني ${diseaseAr} ولم أتعافَ بعد.`,
      kingPositive: () =>
        'بصراحة، أنا راضٍ عن حال المملكة هذه الأيام — الأمور تمشي في طريقها.',
      kingNegative: () =>
        'بصراحة، حال المملكة لا يعجبني — الأمور أصعب مما ينبغي أن تكون.',
      workSkilled: (themeAr: string, level: number) =>
        `أعمل في ${themeAr} منذ زمن، ومهارتي فيها بلغت ${level} من ١٠٠ — الخبرة تفرق فعلاً.`,
      workLearning: (themeAr: string) =>
        `أعمل في ${themeAr} — ما زلت أتعلم أساسيات المهنة يوماً بعد يوم.`,
      workJobless: () =>
        'ما زلت أبحث عن عمل — كل يوم بلا شغل أثقل من الذي قبله.',
    },
    replies: {
      prices: {
        helpful: 'سأخبر أهل بيتي — الأسعار تهم كل بيت في المملكة.',
        plain: 'السوق هكذا دائماً: يوم فوق ويوم تحت.',
        evasive: 'لا أحب الخوض في الأسعار… كل واحد وحظه.',
      },
      vacancy_job: {
        helpful: 'سأدلّ من يبحث عن عمل على هذا المكان — الخبر النافع لا يُحبس.',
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
        helpful: 'المهارة تأتي بالممارسة — استمر وسترى الفرق.',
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
      'اكتشفنا تعديلًا غير صالح في ملف الحفظ، فلم نقبله حفاظًا على عدل اللعبة — بدأت مملكة جديدة، ونسخة من الملف محفوظة للمراجعة.',
    newFamilies: 'وصلت عائلات جديدة',
    familiesLeft: 'غادرت عائلات بسبب سوء الأحوال',
    hungerOccurred: 'أرفف الغذاء لا تكفي — الشعب يعاني من الجوع؛ افتح المستشار لترى الحلقة المكسورة وسببها',
    // Tier 4 (D1): the founding lesson — the buffer is visible in the
    // stores, its days are computed from the real endowment.
    foundingMission: (days: number) =>
      `بدأت مملكتك بمخزون طعام يكفي نحو ${days} أيام — مهمتك الأولى: ابنِ مصدر طعام (مزرعة أو بحر) قبل أن ينفد.`,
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
      `تم شراء الأرض وبناء ${themeName} بمبلغ ${total} ذهب`,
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
    foundingMissionWithWater: (foodDays: number | null, waterDays: number | null) =>
      `مملكتك جاهزة من أول يوم: مزرعة ومحل أكل وبئر وبيوت لشعبك، وسلسلة خبز كاملة من مزرعة القمح للمطحنة للمخبز تشغّل كل من يقدر على الشغل. ${foodDays === null ? 'إنتاج الطعام مغطي أكل الشعب دلوقتي' : `مخزون الطعام يكفي نحو ${foodDays} أيام`} و${waterDays === null ? 'إنتاج البئر مغطي الشرب والشغل دلوقتي' : `الماء نحو ${waterDays} أيام`}، والمزرعة والبئر يجدّدانه. وسّع شغلك وبيوتك قبل ما يكبر شعبك.`,
    waterShortageWarning: (days: number) =>
      days < 1
        ? 'الماء المتبقي يكفي أقل من يوم! ابنِ بئراً الآن حتى لا يعطش الشعب.'
        : `الماء المتبقي يكفي نحو ${days === 1 ? 'يوم واحد' : `${days} أيام`} فقط — ابنِ بئراً قبل أن يعطش الشعب.`,
    // First-session fix S8: the food-days guidance is re-issued, with the
    // new figure, when population growth materially shrinks it.
    foodGuideUpdate: (days: number) =>
      `كبر شعبك وتغيّر الحساب: مخزون الطعام الحالي يكفي نحو ${days} أيام فقط بالمعدل الجديد — ابنِ مصدر طعام إضافياً.`,
  },

  modals: {
    close: 'إغلاق',
    continuePlay: 'متابعة الحكم',
    awayTitle: 'بينما كنت غائباً',
    awaySubtitle: (durationText: string) =>
      `استمرت مملكتك في العمل لمدة ${durationText}.`,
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
      'أثبتّ جدارتك في بناء الأساس! أصبحت الآن متاحة لك جميع فئات البناء: المناجم والصناعة والتجارة والرفاهية وسوق البورصة لتنمية مدينتك.',
    level2Unlocks: [
      'المناجم والمحاجر والغابات لإنتاج الخشب والحجر والمعادن',
      'المخابز والبساتين والمطاعم والمقاهي والورش',
      'المسجد والمسرح والمدرسة والعيادة والحديقة العامة',
      'البورصة وسوق المدينة ومكتب التجارة',
    ],
    level3Title: 'أنجزت أهداف المستوى 2!',
    level3Subtitle: 'المستوى 3 قادم: مملكة بين الممالك',
    level3Body:
      'ازدهرت أول مدينة لك! المستوى 3 لسه قادم ومش مفتوح بعد: لما يفتح هتبقى مملكتك جزءًا من عالم مشترك فيه سفارات وتأشيرات بين الممالك. لحد وقتها واصل تطوير مملكتك.',
    settingsTitle: 'الإعدادات',
    soundLabel: 'المؤثرات الصوتية',
    soundOn: 'مفعّلة',
    soundOff: 'مكتومة',
    soundMuteAction: 'اكتمها',
    soundUnmuteAction: 'شغّلها',
    newGameTitle: 'بدء لعبة جديدة',
    newGameDesc: 'سيؤدي هذا إلى حذف تقدمك المحفوظ والبدء من جديد بـ 750 ذهب.',
    newGameButton: 'لعبة جديدة',
    newGameConfirmPrompt: 'هل أنت متأكد؟ لا يمكن التراجع عن حذف المملكة الحالية. الحفظ الذهبي يبقى محفوظًا كما هو — البداية الجديدة لا تمسّه.',
    newGameConfirmYes: 'نعم، ابدأ من جديد',
    newGameConfirmCancel: 'تراجع',
    goldenTitle: 'الحفظ الذهبي',
    goldenDesc:
      'نقطة رجوع آمنة لا يمسّها الحفظ التلقائي أبدًا. يمكنك تثبيت حالتك الحالية بنفسك، كما تُحفظ لقطة تلقائية عند بداية كل شهر جديد (لا تستبدل تثبيتك اليدوي أبدًا).',
    goldenNone: 'لا يوجد حفظ ذهبي بعد.',
    goldenKindManual: 'تثبيت يدوي',
    goldenKindAuto: 'لقطة شهرية تلقائية',
    goldenDayLabel: 'يوم المملكة',
    goldenRealDateLabel: 'تاريخ الحفظ الحقيقي',
    goldenPinButton: 'ثبّت الحالة الحالية كحفظ ذهبي',
    goldenRestoreButton: 'استعادة الحفظ الذهبي',
    goldenRestoreConfirmPrompt:
      'الاستعادة ستحذف كل تقدمك بعد هذا الحفظ وتعيد المملكة كما كانت يومه بالضبط. هل أنت متأكد؟',
    goldenRestoreConfirmYes: 'نعم، استعد الحفظ الذهبي',
    goldenRestoreDone: 'تمت استعادة الحفظ الذهبي',
    goldenRestoreWriteFailed:
      'الاستعادة ما اتطبقتش — الحفظ على الجهاز فشل، فمملكتك الحالية زي ما هي وما اتمسحش تقدمك. فضّي مساحة أو اسمح للمتصفح بالحفظ وحاول تاني.',
    goldenTampered:
      'ملف الحفظ الذهبي معدّل أو تالف، فلا يمكن استعادته حفاظًا على عدل اللعبة.',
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
      'يبدو أن متصفحك لا يدعم العرض ثلاثي الأبعاد حالياً. لا يزال بإمكانك متابعة حالة مملكتك والأهداف والبورصة من القوائم الجانبية.',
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
    return `${hours} ساعة و ${minutes} دقيقة`;
  }
  if (hours > 0) {
    return `${hours} ساعة`;
  }
  return `${Math.max(1, minutes)} دقيقة`;
}
