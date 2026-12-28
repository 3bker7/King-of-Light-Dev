// V3.1689 — Arabic counted-noun (المعدود) form for a printed
// count: 1 singular, 2 dual, 3-10 plural, 11-99 accusative
// singular, 100+ singular again. Compound counts follow their
// last two digits (103 مواطنين, 111 مواطنًا, 100 مواطن), and
// zero reads singular («0 مواطن»). Display only.
export interface CountNounFormsAr {
  /** 0, 1 and 100+ (e.g. «مواطن», «مرة»). */
  one: string;
  /** 2 (e.g. «مواطنان», «مرتان»). */
  two: string;
  /** 3-10 (e.g. «مواطنين», «مرات»). */
  few: string;
  /** 11-99 (e.g. «مواطنًا», «مرة»). */
  many: string;
}

export function countedNounAr(n: number, forms: CountNounFormsAr): string {
  const count = Math.abs(Math.floor(n));
  const tail = count % 100;
  if (count === 2) return forms.two;
  if (tail >= 3 && tail <= 10) return forms.few;
  if (tail >= 11 && tail <= 99) return forms.many;
  return forms.one;
}

/** Verb agreeing with its counted noun (V3.1812): 1 singular,
 *  2 dual, 3-10 plural, 11-99 singular again («11 قريبًا يسكن»,
 *  not «يسكنون»); compounds follow their last two digits, and
 *  zero keeps the plural («0 تعافوا»). Display only. */
export function countedVerbAr(
  n: number, one: string, two: string, few: string,
): string {
  if (Math.abs(Math.floor(n)) === 0) return few;
  return countedNounAr(n, { one, two, few, many: one });
}

export const CITIZEN_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مواطن', two: 'مواطنان', few: 'مواطنين', many: 'مواطنًا',
};

export const TIMES_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مرة', two: 'مرتان', few: 'مرات', many: 'مرة',
};

/** «5 مواطنين» / «11 مواطنًا» — count with its citizen noun. */
export const citizensCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, CITIZEN_COUNT_FORMS_AR)}`;

export const CITIZEN_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مواطن', two: 'مواطنين', few: 'مواطنين', many: 'مواطنًا',
};

/** «شراكة 2 مواطنين» / «شراكة 11 مواطنًا» — citizen count after
 *  a verbal noun (oblique dual). */
export const citizensObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, CITIZEN_OBJECT_COUNT_FORMS_AR)}`;

/** «5 مرات» / «11 مرة» — count with its times noun. */
export const timesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, TIMES_COUNT_FORMS_AR)}`;

export const TIMES_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مرة', two: 'مرتين', few: 'مرات', many: 'مرة',
};

/** «تكرر مرتين» — adverbial times count after a verb
 *  (oblique dual, V3.1896; dual alone says two, V3.1931). */
export const timesObjectCountAr = (n: number): string =>
  n === 2 ? 'مرتين' : `${n} ${countedNounAr(n, TIMES_OBJECT_COUNT_FORMS_AR)}`;

export const UNIT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'وحدة', two: 'وحدتان', few: 'وحدات', many: 'وحدة',
};

export const DAY_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'يوم', two: 'يومان', few: 'أيام', many: 'يوم',
};

export const POINT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'نقطة', two: 'نقطتان', few: 'نقاط', many: 'نقطة',
};

export const SOUL_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'نسمة', two: 'نسمتان', few: 'نسمات', many: 'نسمة',
};

export const ALERT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'تنبيه', two: 'تنبيهان', few: 'تنبيهات', many: 'تنبيهًا',
};

export const NOTICE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'إشعار', two: 'إشعاران', few: 'إشعارات', many: 'إشعارًا',
};

/** «3 تنبيهات» / «11 تنبيهًا» — count with its alert noun. */
export const alertsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, ALERT_COUNT_FORMS_AR)}`;

/** «3 إشعارات» / «11 إشعارًا» — count with its notice noun. */
export const noticesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, NOTICE_COUNT_FORMS_AR)}`;

export const GOAL_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'هدف', two: 'هدفان', few: 'أهداف', many: 'هدفًا',
};

/** «3 أهداف» / «11 هدفًا» — count with its goal noun. */
export const goalsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, GOAL_COUNT_FORMS_AR)}`;

export const GOAL_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'هدف', two: 'هدفين', few: 'أهداف', many: 'هدفًا',
};

/** «من 2 هدفين» — goal count after a preposition (V3.1864). */
export const goalsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, GOAL_OBJECT_COUNT_FORMS_AR)}`;

export const PLOT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قطعة', two: 'قطعتان', few: 'قطع', many: 'قطعة',
};

/** «3 قطع» / «11 قطعة» — count with its land-plot noun. */
export const plotsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PLOT_COUNT_FORMS_AR)}`;

export const PLOT_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قطعة', two: 'قطعتين', few: 'قطع', many: 'قطعة',
};

/** «من 2 قطعتين» — plot count after a preposition (V3.1883). */
export const plotsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PLOT_OBJECT_COUNT_FORMS_AR)}`;

export const ALLY_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'حليف', two: 'حليفان', few: 'حلفاء', many: 'حليفًا',
};

/** «3 حلفاء» / «11 حليفًا» — count with its ally noun. */
export const alliesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, ALLY_COUNT_FORMS_AR)}`;

export const TYPE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'نوع', two: 'نوعان', few: 'أنواع', many: 'نوعًا',
};

/** «3 أنواع» / «11 نوعًا» — count with its type noun. */
export const typesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, TYPE_COUNT_FORMS_AR)}`;

export const TYPE_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'نوع', two: 'نوعين', few: 'أنواع', many: 'نوعًا',
};

/** «من 2 نوعين» / «11 نوعًا» — type count after a preposition
 *  (oblique dual). */
export const typesObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, TYPE_OBJECT_COUNT_FORMS_AR)}`;

export const CONTRACT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'عقد', two: 'عقدان', few: 'عقود', many: 'عقدًا',
};

/** «5 وحدات» / «11 وحدة» — count with its unit noun. */
export const unitsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, UNIT_COUNT_FORMS_AR)}`;

/** «2 وحدتا صوف» / «5 وحدات صوف» — unit count governing the
 *  resource name after it (V3.2011): in idafa the dual drops
 *  its ن («وحدتان صوف» was wrong), other counts unchanged. */
export const unitsOfAr = (n: number, nameAr: string): string =>
  n === 2 ? `2 وحدتا ${nameAr}` : `${unitsCountAr(n)} ${nameAr}`;

/** «3 عقود» / «11 عقدًا» — count with its contract noun. */
export const contractsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, CONTRACT_COUNT_FORMS_AR)}`;
export const CONTRACT_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'عقد', two: 'عقدين', few: 'عقود', many: 'عقدًا',
};

/** «من 2 عقدين» / «11 عقدًا» — contract count after a
 *  preposition (oblique dual, V3.1880). */
export const contractsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, CONTRACT_OBJECT_COUNT_FORMS_AR)}`;

export const PARTNER_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'شريك', two: 'شريكان', few: 'شركاء', many: 'شريكًا',
};

/** «2 شريكان» / «6 شركاء» — partnership partner count (V3.1942). */
export const partnersCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PARTNER_COUNT_FORMS_AR)}`;

export const TENANT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مستأجر', two: 'مستأجران', few: 'مستأجرين', many: 'مستأجرًا',
};

/** «2 مستأجران» / «3 مستأجرين» — hotel tenant count (V3.1948). */
export const tenantsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, TENANT_COUNT_FORMS_AR)}`;

export const WORKER_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'عامل', two: 'عاملان', few: 'عمال', many: 'عاملًا',
};

/** «3 عمال» / «11 عاملًا» — count with its worker noun. */
export const workersCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, WORKER_COUNT_FORMS_AR)}`;

export const WORKER_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'عامل', two: 'عاملين', few: 'عمال', many: 'عاملًا',
};

/** «من 2 عاملين» — worker count after a preposition (V3.1875). */
export const workersObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, WORKER_OBJECT_COUNT_FORMS_AR)}`;

export const LINE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'سطر', two: 'سطران', few: 'أسطر', many: 'سطرًا',
};

/** «3 أسطر» / «11 سطرًا» — count with its line noun. */
export const linesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, LINE_COUNT_FORMS_AR)}`;

export const REPORT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'تقرير', two: 'تقاريران', few: 'تقارير', many: 'تقريرًا',
};

/** «3 تقارير» / «11 تقريرًا» — count with its report noun. */
export const reportsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, REPORT_COUNT_FORMS_AR)}`;

export const ROUTE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'طريق', two: 'طريقان', few: 'طرق', many: 'طريقًا',
};

/** «3 طرق» / «11 طريقًا» — count with its route noun. */
export const routesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, ROUTE_COUNT_FORMS_AR)}`;

export const FAX_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'برقية', two: 'برقيتان', few: 'برقيات', many: 'برقية',
};

/** «4 برقيات» / «11 برقية» — count with its fax noun. */
export const faxesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, FAX_COUNT_FORMS_AR)}`;

/** «5 أيام» / «11 يوم» — count with its day noun. */
export const daysCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, DAY_COUNT_FORMS_AR)}`;

export const DAY_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'يوم', two: 'يومين', few: 'أيام', many: 'يوم',
};

/** «سجل أكله 2 يومين» / «3 أيام» — day count after a verb
 *  (oblique dual, V3.1935). */
export const daysObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, DAY_OBJECT_COUNT_FORMS_AR)}`;

export const REAL_DAY_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'يوم حقيقي', two: 'يومان حقيقيان',
  few: 'أيام حقيقية', many: 'يوم حقيقي',
};

/** «2 يومان حقيقيان» / «3 أيام حقيقية» — real-day count with
 *  adjective agreement (market listing expiry). */
export const realDaysCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, REAL_DAY_COUNT_FORMS_AR)}`;

export const FAMILY_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أسرة', two: 'أسرتان', few: 'أسر', many: 'أسرة',
};

/** «3 أسر» / «11 أسرة» — count with its family noun. */
export const familiesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, FAMILY_COUNT_FORMS_AR)}`;

export const FAMILY_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أسرة', two: 'أسرتين', few: 'أسر', many: 'أسرة',
};

/** «من 2 أسرتين» / «من 11 أسرة» — family count after a
 *  preposition (oblique dual, V3.1954). */
export const familiesObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, FAMILY_OBJECT_COUNT_FORMS_AR)}`;

export const MONTH_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'شهر', two: 'شهران', few: 'أشهر', many: 'شهر',
};

/** «3 أشهر» / «11 شهر» — count with its month noun. */
export const monthsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, MONTH_COUNT_FORMS_AR)}`;

export const BUILDING_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مبنى', two: 'مبنيان', few: 'مبانٍ', many: 'مبنى',
};

/** «3 مبانٍ» / «11 مبنى» — count with its building noun. */
export const buildingsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, BUILDING_COUNT_FORMS_AR)}`;

export const BUILDING_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مبنى', two: 'مبنيين', few: 'مبانٍ', many: 'مبنى',
};

/** «لـ2 مبنيين» / «من 3 مبانٍ» — building count after a
 *  preposition (oblique dual, V3.1881). */
export const buildingsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, BUILDING_OBJECT_COUNT_FORMS_AR)}`;

export const MOVEMENT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'حركة', two: 'حركتان', few: 'حركات', many: 'حركة',
};

/** «3 حركات» / «11 حركة» — count with its movement noun. */
export const movementsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, MOVEMENT_COUNT_FORMS_AR)}`;

export const THEFT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'سرقة', two: 'سرقتان', few: 'سرقات', many: 'سرقة',
};

/** «3 سرقات» / «11 سرقة» — count with its theft noun. */
export const theftsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, THEFT_COUNT_FORMS_AR)}`;

export const INJURY_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'إصابة', two: 'إصابتان', few: 'إصابات', many: 'إصابة',
};

/** «3 إصابات» / «11 إصابة» — count with its injury noun. */
export const injuriesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, INJURY_COUNT_FORMS_AR)}`;

export const DECEASED_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'متوفى', two: 'متوفيان', few: 'متوفون', many: 'متوفى',
};

/** «3 متوفون» / «11 متوفى» — count with its deceased noun. */
export const deceasedCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, DECEASED_COUNT_FORMS_AR)}`;

/** «3 نقاط» / «11 نقطة» — count with its point noun. */
export const pointsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, POINT_COUNT_FORMS_AR)}`;

export const YEAR_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'سنة', two: 'سنتان', few: 'سنوات', many: 'سنة',
};

/** «3 سنوات» / «11 سنة» — count with its year noun. */
export const yearsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, YEAR_COUNT_FORMS_AR)}`;

export const YEAR_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'عامًا', two: 'عامين', few: 'أعوام', many: 'عامًا',
};

/** «عن عمر 2 عامين» / «عن عمر 3 أعوام» — age amount. */
export const yearsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, YEAR_OBJECT_COUNT_FORMS_AR)}`;

export const CHILD_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'طفل', two: 'طفلان', few: 'أطفال', many: 'طفلًا',
};

/** «3 أطفال» / «11 طفلًا» — count with its child noun. */
export const childrenCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, CHILD_COUNT_FORMS_AR)}`;

export const NEWCOMER_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قادم', two: 'قادمان', few: 'قادمين', many: 'قادمًا',
};

/** «3 قادمين» / «11 قادمًا» — count with its newcomer noun. */
export const newcomersCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, NEWCOMER_COUNT_FORMS_AR)}`;

/** Waiting verb agreeing with its count: ينتظر/ينتظران/ينتظرون. */
export const waitingVerbAr = (n: number): string =>
  countedVerbAr(n, 'ينتظر', 'ينتظران', 'ينتظرون');

/** Working verb agreeing with its count (V3.1816):
 *  بيشتغل/بيشتغلان/بيشتغلوا. */
export const workingVerbAr = (n: number): string =>
  countedVerbAr(n, 'بيشتغل', 'بيشتغلان', 'بيشتغلوا');

/** Paid verb agreeing with its count (V3.1816):
 *  بيقبض/بيقبضان/بيقبضوا. */
export const paidVerbAr = (n: number): string =>
  countedVerbAr(n, 'بيقبض', 'بيقبضان', 'بيقبضوا');

/** «شغله/شغلهما/شغلهم» agreeing with its count (V3.1816). */
export const theirWorkAr = (n: number): string =>
  countedVerbAr(n, 'شغله', 'شغلهما', 'شغلهم');

/** «3 قادمين ينتظرون» — waiting newcomers, noun and verb agreeing. */
export const newcomersWaitingCountAr = (n: number): string =>
  `${newcomersCountAr(n)} ${waitingVerbAr(n)}`;

export const DECISION_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قرار', two: 'قراران', few: 'قرارات', many: 'قرارًا',
};

/** «3 قرارات» / «11 قرارًا» — count with its decision noun. */
export const decisionsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, DECISION_COUNT_FORMS_AR)}`;

export const DEAL_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'صفقة', two: 'صفقتان', few: 'صفقات', many: 'صفقة',
};

/** «3 صفقات» / «11 صفقة» — count with its deal noun. */
export const dealsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, DEAL_COUNT_FORMS_AR)}`;

export const GOODS_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'سلعة', two: 'سلعتان', few: 'سلع', many: 'سلعة',
};

/** «3 سلع» / «11 سلعة» — count with its goods noun. */
export const goodsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, GOODS_COUNT_FORMS_AR)}`;

export const SEAT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مقعد', two: 'مقعدان', few: 'مقاعد', many: 'مقعدًا',
};

/** «3 مقاعد» / «11 مقعدًا» — count with its seat noun. */
export const seatsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SEAT_COUNT_FORMS_AR)}`;
export const SEAT_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مقعد', two: 'مقعدين', few: 'مقاعد', many: 'مقعدًا',
};

/** «من 2 مقعدين» / «11 مقعدًا» — seat count after a
 *  preposition (oblique dual, V3.1880). */
export const seatsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SEAT_OBJECT_COUNT_FORMS_AR)}`;

export const OFFER_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'عرض', two: 'عرضان', few: 'عروض', many: 'عرضًا',
};

/** «3 عروض» / «11 عرضًا» — count with its offer noun. */
export const offersCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, OFFER_COUNT_FORMS_AR)}`;

export const REQUEST_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'طلب', two: 'طلبان', few: 'طلبات', many: 'طلبًا',
};

/** «3 طلبات» / «11 طلبًا» — count with its request noun. */
export const requestsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, REQUEST_COUNT_FORMS_AR)}`;

export const PROJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مشروع', two: 'مشروعان', few: 'مشاريع', many: 'مشروعًا',
};

/** «3 مشاريع» / «11 مشروعًا» — count with its project noun. */
export const projectsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PROJECT_COUNT_FORMS_AR)}`;

export const PRIVATE_PROJECT_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مشروع خاص', two: 'مشروعين خاصين',
  few: 'مشاريع خاصة', many: 'مشروعًا خاصًا',
};

/** «يملك 2 مشروعين خاصين يدران عليه دخلًا» — private-project
 *  count as verb object, adjective and income verb agreeing. */
export const privateProjectsIncomeAr = (n: number): string =>
  `${n} ${countedNounAr(n, PRIVATE_PROJECT_OBJECT_COUNT_FORMS_AR)} ${
    Math.abs(Math.floor(n)) === 2 ? 'يدران'
      : countedNounAr(n, PRIVATE_PROJECT_OBJECT_COUNT_FORMS_AR) ===
          PRIVATE_PROJECT_OBJECT_COUNT_FORMS_AR.few ? 'تدرّ' : 'يدرّ'
  } عليه دخلًا`;

export const LAND_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أرض', two: 'أرضان', few: 'أراضٍ', many: 'أرضًا',
};

/** «3 أراضٍ» / «11 أرضًا» — count with its land noun. */
export const landsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, LAND_COUNT_FORMS_AR)}`;

export const LAND_OR_PROJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أرض/مشروع', two: 'أرضان/مشروعان',
  few: 'أراضٍ/مشاريع', many: 'أرضًا/مشروعًا',
};

/** «2 أرضان/مشروعان» / «11 أرضًا/مشروعًا» — inherited
 *  land-or-project count (V3.1821). */
export const landsOrProjectsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, LAND_OR_PROJECT_COUNT_FORMS_AR)}`;

export const LAND_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أرض', two: 'أرضين', few: 'أراضٍ', many: 'أرضًا',
};

/** «شراء 2 أرضين» / «تم شراء 11 أرضًا» — land count as verb
 *  object or after a verbal noun (oblique dual). */
export const landsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, LAND_OBJECT_COUNT_FORMS_AR)}`;

export const OTHER_LAND_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أرض أخرى', two: 'أرضين أخريين',
  few: 'أراضٍ أخرى', many: 'أرضًا أخرى',
};

/** «و2 أرضين أخريين» / «و3 أراضٍ أخرى» — other-land count as
 *  verb object (oblique dual, adjective agreeing). */
export const otherLandsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, OTHER_LAND_OBJECT_COUNT_FORMS_AR)}`;

export const PLEDGED_LAND_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أرض مرهونة', two: 'أرضان مرهونتان',
  few: 'أراضٍ مرهونة', many: 'أرضًا مرهونة',
};

/** «3 أراضٍ مرهونة» / «2 أرضان مرهونتان» — pledged-land count. */
export const pledgedLandsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PLEDGED_LAND_COUNT_FORMS_AR)}`;

export const NEWBORN_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مولود جديد', two: 'مولودان جديدان',
  few: 'مواليد جدد', many: 'مولودًا جديدًا',
};

/** «3 مواليد جدد» / «11 مولودًا جديدًا» — newborn count. */
export const newbornsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, NEWBORN_COUNT_FORMS_AR)}`;

export const ARRIVAL_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'وافد جديد', two: 'وافدان جديدان',
  few: 'وافدين جدد', many: 'وافدًا جديدًا',
};

/** «5 وافدين جدد» / «12 وافدًا جديدًا» — arrival count. */
export const arrivalsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, ARRIVAL_COUNT_FORMS_AR)}`;

export const DEATH_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'وفاة', two: 'وفاتان', few: 'وفيات', many: 'وفاة',
};

/** «4 وفيات» / «11 وفاة» — death count. */
export const deathsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, DEATH_COUNT_FORMS_AR)}`;

export const ESTATE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'تركة', two: 'تركتان', few: 'تركات', many: 'تركة',
};

/** «3 تركات» / «11 تركة» — settled-estate count. */
export const estatesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, ESTATE_COUNT_FORMS_AR)}`;

export const OTHER_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'آخر', two: 'آخران', few: 'آخرون', many: 'آخر',
};

/** «3 آخرون» / «2 آخران» — remaining-others count. */
export const othersCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, OTHER_COUNT_FORMS_AR)}`;

export const LAND_PROJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أرض/مشروع', two: 'أرضان/مشروعان',
  few: 'أراضٍ/مشاريع', many: 'أرضًا/مشروعًا',
};

/** «3 أراضٍ/مشاريع» — managed land/project count. */
export const landsProjectsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, LAND_PROJECT_COUNT_FORMS_AR)}`;

export const OUTFIT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'زي', two: 'زيان', few: 'أزياء', many: 'زيًا',
};

/** «3 أزياء» / «11 زيًا» — outfit count. */
export const outfitsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, OUTFIT_COUNT_FORMS_AR)}`;

export const OUTFIT_SET_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'طقم', two: 'طقمان', few: 'أطقم', many: 'طقمًا',
};

/** «3 أطقم» / «11 طقمًا» — outfit-set count. */
export const outfitSetsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, OUTFIT_SET_COUNT_FORMS_AR)}`;

export const WORN_OUT_OUTFIT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مهتري', two: 'مهتريان', few: 'مهترية', many: 'مهتريًا',
};

/** «2 مهتريان» / «3 مهترية» — worn-out outfit count (V3.1804). */
export const wornOutOutfitsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, WORN_OUT_OUTFIT_COUNT_FORMS_AR)}`;

export const NEW_GRAVE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قبر جديد', two: 'قبران جديدان',
  few: 'قبور جديدة', many: 'قبرًا جديدًا',
};

/** «3 قبور جديدة» / «11 قبرًا جديدًا» — new-grave count. */
export const newGravesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, NEW_GRAVE_COUNT_FORMS_AR)}`;

export const NEW_INJURY_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'إصابة جديدة', two: 'إصابتان جديدتان',
  few: 'إصابات جديدة', many: 'إصابة جديدة',
};

/** «5 إصابات جديدة» / «11 إصابة جديدة» — new-case count. */
export const newInjuriesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, NEW_INJURY_COUNT_FORMS_AR)}`;

export const PATIENT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مريض', two: 'مريضان', few: 'مرضى', many: 'مريضًا',
};

/** «4 مرضى» / «11 مريضًا» — patient count. */
export const patientsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PATIENT_COUNT_FORMS_AR)}`;

/** Recovered verb agreeing with its count: تعافى/تعافيا/تعافوا. */
export const recoveredVerbAr = (n: number): string =>
  countedVerbAr(n, 'تعافى', 'تعافيا', 'تعافوا');

export const PLAIN_NEWBORN_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مولود', two: 'مولودان', few: 'مواليد', many: 'مولودًا',
};

/** «3 مواليد» / «11 مولودًا» — newborn count, no adjective. */
export const plainNewbornsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PLAIN_NEWBORN_COUNT_FORMS_AR)}`;

export const MARRIAGE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'زواج', two: 'زواجان', few: 'زيجات', many: 'زواجًا',
};

/** «3 زيجات» / «11 زواجًا» — marriage count. */
export const marriagesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, MARRIAGE_COUNT_FORMS_AR)}`;

export const FAMILY_HOUSED_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أسرة سكنت', two: 'أسرتان سكنتا',
  few: 'أسر سكنت', many: 'أسرة سكنت',
};

/** «3 أسر سكنت» / «11 أسرة سكنت» — housed-family count. */
export const familiesHousedCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, FAMILY_HOUSED_COUNT_FORMS_AR)}`;

export const FAMILY_NEEDING_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أسرة احتاجت', two: 'أسرتان احتاجتا',
  few: 'أسر احتاجت', many: 'أسرة احتاجت',
};

/** «3 أسر احتاجت» / «11 أسرة احتاجت» — needing-family count. */
export const familiesNeedingCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, FAMILY_NEEDING_COUNT_FORMS_AR)}`;

export const FAMILY_AT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أسرة', two: 'أسرتين', few: 'أسر', many: 'أسرة',
};

/** «عند 3 أسر» / «عند 2 أسرتين» — family count after عند. */
export const familiesAtCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, FAMILY_AT_COUNT_FORMS_AR)}`;

export const GROUPED_EVENT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'حدث مجمع', two: 'حدثان مجمعان',
  few: 'أحداث مجمعة', many: 'حدثًا مجمعًا',
};

/** «3 أحداث مجمعة» / «11 حدثًا مجمعًا» — grouped-event count. */
export const groupedEventsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, GROUPED_EVENT_COUNT_FORMS_AR)}`;

export const EVENT_KIND_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'نوع', two: 'نوعين', few: 'أنواع', many: 'نوعًا',
};

/** «في 3 أنواع» / «في نوعين» — event-kind count after في. */
export const eventKindsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, EVENT_KIND_COUNT_FORMS_AR)}`;

export const OTHER_EVENT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'حدث آخر', two: 'حدثان آخران',
  few: 'أحداث أخرى', many: 'حدثًا آخر',
};

/** «3 أحداث أخرى» / «11 حدثًا آخر» — remaining-event count. */
export const otherEventsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, OTHER_EVENT_COUNT_FORMS_AR)}`;

export const HOUSE_WORKING_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'بيت شغال', two: 'بيتان شغالان',
  few: 'بيوت شغالة', many: 'بيتًا شغالًا',
};

/** «4 بيوت شغالة» / «11 بيتًا شغالًا» — working-house count. */
export const workingHousesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, HOUSE_WORKING_COUNT_FORMS_AR)}`;

export const HOUSE_STOPPED_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'بيت متوقف', two: 'بيتان متوقفان',
  few: 'بيوت متوقفة', many: 'بيتًا متوقفًا',
};

/** «3 بيوت متوقفة» / «11 بيتًا متوقفًا» — stopped-house count. */
export const stoppedHousesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, HOUSE_STOPPED_COUNT_FORMS_AR)}`;

export const PLACE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مكان', two: 'مكانان', few: 'أماكن', many: 'مكانًا',
};

/** «10 أماكن» / «11 مكانًا» — free-place count. */
export const placesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PLACE_COUNT_FORMS_AR)}`;

export const PLACE_STOPPED_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مكان متوقف آخر', two: 'مكانان متوقفان آخران',
  few: 'أماكن متوقفة أخرى', many: 'مكانًا متوقفًا آخر',
};

/** «2 مكانان متوقفان آخران» / «11 مكانًا متوقفًا آخر» — hidden
 *  stopped-place count with adjective agreement. */
export const stoppedPlacesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PLACE_STOPPED_COUNT_FORMS_AR)}`;

export const RECORD_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قيد', two: 'قيدان', few: 'قيود', many: 'قيدًا',
};

/** «3 قيود» / «11 قيدًا» — stale-record count. */
export const recordsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, RECORD_COUNT_FORMS_AR)}`;

export const GRAVE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قبر', two: 'قبران', few: 'قبور', many: 'قبرًا',
};

/** «3 قبور» / «11 قبرًا» — grave count. */
export const gravesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, GRAVE_COUNT_FORMS_AR)}`;

export const GRAVE_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قبر', two: 'قبرين', few: 'قبور', many: 'قبرًا',
};

/** «من 2 قبرين» — grave count after a preposition (V3.1865). */
export const gravesObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, GRAVE_OBJECT_COUNT_FORMS_AR)}`;

export const VISIT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'زيارة', two: 'زيارتان', few: 'زيارات', many: 'زيارة',
};

/** «3 زيارات» / «11 زيارة» — family-visit count. */
export const visitsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, VISIT_COUNT_FORMS_AR)}`;

export const UNEMPLOYED_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'عاطل', two: 'عاطلان', few: 'عاطلين', many: 'عاطلًا',
};

/** «3 عاطلين» / «11 عاطلًا» — unemployed count. */
export const unemployedCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, UNEMPLOYED_COUNT_FORMS_AR)}`;

export const BACHELOR_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أعزب', two: 'أعزبان', few: 'عزّاب', many: 'أعزبًا',
};

/** «3 عزّاب» / «11 أعزبًا» — bachelor count. */
export const bachelorsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, BACHELOR_COUNT_FORMS_AR)}`;

/** Pronoun agreeing with its count (V3.1968): «1 أعزب له»,
 *  «2 أعزبان لهما», «3 عزّاب لهم», and eleven keeps the plural
 *  pronoun («11 أعزبًا لهم») even though its verb is singular. */
export const forThemAr = (n: number): string =>
  n === 1 ? 'له' : n === 2 ? 'لهما' : 'لهم';

/** «تعلّمهم» pronoun agreeing with its count (V3.1995):
 *  «1 طفل تعلّمه», «2 طفلان تعلّمهما», «3 أطفال تعلّمهم»,
 *  and eleven/a hundred keep the plural pronoun even though
 *  their counted noun is singular. */
export const teachesThemAr = (n: number): string =>
  n === 1 ? 'تعلّمه' : n === 2 ? 'تعلّمهما' : 'تعلّمهم';

/** «يكسوهم» pronoun agreeing with its count (V3.1996):
 *  «1 مواطن يكسوه», «2 مواطنان يكسوهما», «3 مواطنين يكسوهم»,
 *  and eleven/a hundred keep the plural pronoun even though
 *  their counted noun is singular. */
export const clothesThemAr = (n: number): string =>
  n === 1 ? 'يكسوه' : n === 2 ? 'يكسوهما' : 'يكسوهم';

/** «مانعهم» pronoun agreeing with its count (V3.2001):
 *  «1 مواطن مانعه», «2 مواطنان مانعهما», «3 مواطنين مانعهم»,
 *  and eleven/a hundred keep the plural pronoun even though
 *  their counted noun is singular. */
export const preventingThemAr = (n: number): string =>
  n === 1 ? 'مانعه' : n === 2 ? 'مانعهما' : 'مانعهم';

/** Housing-need phrase agreeing with its count (V3.2002),
 *  gender-neutral at every count: count alone cannot tell
 *  women from men, so one reads «والبيت غير متوفر بعد»
 *  (V3.2022, never «وده محتاج بيت»), two «والسكن غير متوفر
 *  لهما» (V3.2017), and three/eleven «والبيوت غير متوفرة
 *  بعد» (V3.2022, never «ودول محتاجين بيوت»). */
export const theyNeedHomesAr = (n: number): string =>
  n === 1 ? 'والبيت غير متوفر بعد'
    : n === 2 ? 'والسكن غير متوفر لهما'
      : 'والبيوت غير متوفرة بعد';

/** «ودول مش بيتحسبوا شغل» agreeing with its count (V3.2003):
 *  «1 قيد وده مش بيتحسب», «2 قيدان وهما مش بيتحسبا»,
 *  «3 قيود ودول مش بيتحسبوا», eleven plural too. */
export const staleNotCountedAr = (n: number): string =>
  n === 1 ? 'وده مش بيتحسب شغل في السجل'
    : n === 2 ? 'وهما مش بيتحسبا شغل في السجل'
      : 'ودول مش بيتحسبوا شغل في السجل';

/** «قيودهم» pronoun agreeing with its count (V3.2001):
 *  «1 مواطن قيوده», «2 مواطنان قيودهما», «3 مواطنين قيودهم»,
 *  eleven/a hundred plural too. */
export const theirRecordsAr = (n: number): string =>
  n === 1 ? 'قيوده' : n === 2 ? 'قيودهما' : 'قيودهم';

/** «أصلهم» pronoun agreeing with its count (V3.2004):
 *  «1 مواطن أصله», «2 مواطنان أصلهما», «3 مواطنين أصلهم»,
 *  zero/eleven/a hundred plural too. */
export const theirOriginAr = (n: number): string =>
  n === 1 ? 'أصله' : n === 2 ? 'أصلهما' : 'أصلهم';

/** «تسجيلهم» pronoun agreeing with its count (V3.2005):
 *  «1 ساكن مخيم تسجيله», «2 ساكنان تسجيلهما»,
 *  «3 سكان تسجيلهم», camp cap six plural too. */
export const theirRegistrationAr = (n: number): string =>
  n === 1 ? 'تسجيله' : n === 2 ? 'تسجيلهما' : 'تسجيلهم';

/** «أشكالهم» pronoun agreeing with its count (V3.2005):
 *  «1 ساكن مخيم شكله», «2 ساكنان شكلاهما»,
 *  «3 سكان أشكالهم», camp cap six plural too. */
export const theirFiguresAr = (n: number): string =>
  n === 1 ? 'شكله' : n === 2 ? 'شكلاهما' : 'أشكالهم';

/** « — أقدمهم» suffix agreeing with its count (V3.1997):
 *  dropped at one (no group to be oldest of), «أقدمهما» at
 *  two, «أقدمهم» at plural counts, eleven/a hundred too.
 *  An all-female group reads «أقدمهن» (V3.2000). */
export const oldestOfThemSuffixAr = (
  n: number, allFemale = false,
): string =>
  n === 1 ? '' : n === 2 ? ' — أقدمهما'
    : allFemale ? ' — أقدمهن' : ' — أقدمهم';

/** «منهم» pronoun agreeing with its count (V3.1989): «1 مواطن
 *  منه», «2 مواطنان منهما», «3 مواطنين منهم», eleven plural. */
export const fromThemAr = (n: number): string =>
  countedNounAr(n, { one: 'منه', two: 'منهما', few: 'منهم', many: 'منهم' });

/** Feminine «منها» pronoun agreeing with its count (V3.1992):
 *  «1 شحنة منها», «2 شحنتان منهما», and non-human plural
 *  counts keep the feminine singular («3 شحنات منها»,
 *  «11 شحنة منها»); zero reads «منها» too. */
export const fromThemFeminineAr = (n: number): string =>
  countedNounAr(n, { one: 'منها', two: 'منهما', few: 'منها', many: 'منها' });

/** «عندهم» pronoun agreeing with its count (V3.1993):
 *  «1 مواطن عنده», «2 مواطنان عندهما», «3 مواطنين عندهم»,
 *  eleven plural, and zero keeps the plural («0 عندهم»). */
export const theyHaveAr = (n: number): string =>
  Math.abs(Math.floor(n)) === 0
    ? 'عندهم'
    : countedNounAr(n, {
        one: 'عنده', two: 'عندهما', few: 'عندهم', many: 'عندهم',
      });

/** CV pronoun agreeing with its count (V3.1979): «1 عاطل سيرته»,
 *  «2 عاطلان سيرتهما», «3 عاطلين سيرهم», eleven plural too. */
export const theirCvAr = (n: number): string =>
  countedNounAr(n, {
    one: 'سيرته', two: 'سيرتهما', few: 'سيرهم', many: 'سيرهم',
  });

/** Close-relatives pronoun agreeing with its count (V3.1980):
 *  «1 مواطن قريبه القريب», «2 مواطنان قريباهما القريبان»,
 *  «3 مواطنين قرايبهم القريبين», eleven keeps the plural. */
export const theirCloseRelativesAr = (n: number): string =>
  countedNounAr(n, {
    one: 'قريبه القريب',
    two: 'قريباهما القريبان',
    few: 'قرايبهم القريبين',
    many: 'قرايبهم القريبين',
  });

/** «اللي موجود» agreeing with its count (V3.2020): «1 مواطن
 *  اللي موجود», «2 مواطنان اللي موجودان», «3 مواطنين اللي
 *  موجودين», eleven keeps the plural mirroring the line tail. */
export const presentAr = (n: number): string =>
  countedNounAr(n, {
    one: 'موجود',
    two: 'موجودان',
    few: 'موجودين',
    many: 'موجودين',
  });

export const SEEKER_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'باحث', two: 'باحثان', few: 'باحثين', many: 'باحثًا',
};

/** «3 باحثين» / «11 باحثًا» — active-CV seeker count. */
export const seekersCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SEEKER_COUNT_FORMS_AR)}`;

export const STALE_RECORD_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قيد عمل قديم', two: 'قيدا عمل قديمان',
  few: 'قيود عمل قديمة', many: 'قيد عمل قديمًا',
};

/** «3 قيود عمل قديمة» / «11 قيد عمل قديمًا» — stale-record count. */
export const staleRecordsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, STALE_RECORD_COUNT_FORMS_AR)}`;

export const SINCE_HOUR_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'ساعة', two: 'ساعتين', few: 'ساعات', many: 'ساعة',
};

/** «منذ 5 ساعات» / «منذ ساعتين» — hour count after منذ. */
export const sinceHoursCountAr = (n: number): string =>
  n === 2 ? 'ساعتين' : `${n} ${countedNounAr(n, SINCE_HOUR_COUNT_FORMS_AR)}`;

export const SINCE_DAY_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'يوم', two: 'يومين', few: 'أيام', many: 'يوم',
};

/** «منذ 4 أيام» / «منذ يومين» — day count after منذ. */
export const sinceDaysCountAr = (n: number): string =>
  n === 2 ? 'يومين' : `${n} ${countedNounAr(n, SINCE_DAY_COUNT_FORMS_AR)}`;

export const SINCE_MONTH_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'شهر', two: 'شهرين', few: 'أشهر', many: 'شهر',
};

/** «منذ 3 أشهر» / «منذ شهرين» — month count after منذ. */
export const sinceMonthsCountAr = (n: number): string =>
  n === 2 ? 'شهرين' : `${n} ${countedNounAr(n, SINCE_MONTH_COUNT_FORMS_AR)}`;

export const ADULT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'بالغ', two: 'بالغان', few: 'بالغين', many: 'بالغًا',
};

/** «3 بالغين» / «11 بالغًا» — adult count. */
export const adultsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, ADULT_COUNT_FORMS_AR)}`;

export const ADULT_FEMALE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'بالغة', two: 'بالغتان', few: 'بالغات', many: 'بالغة',
};

/** Adult count agreeing with the group's gender (V3.2000): an
 *  all-female group reads «1 بالغة» / «3 بالغات» / «11 بالغة»;
 *  a mixed or male group keeps the masculine generic. */
export const adultsGenderCountAr = (
  n: number, allFemale: boolean,
): string =>
  `${n} ${countedNounAr(n, allFemale
    ? ADULT_FEMALE_COUNT_FORMS_AR : ADULT_COUNT_FORMS_AR)}`;

export const ADULT_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'بالغ', two: 'بالغين', few: 'بالغين', many: 'بالغًا',
};

/** «من 2 بالغين» / «11 بالغًا» — adult count after a preposition
 *  (oblique dual). */
export const adultsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, ADULT_OBJECT_COUNT_FORMS_AR)}`;

export const PAIR_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'زوج', two: 'زوجان', few: 'أزواج', many: 'زوجًا',
};

/** «3 أزواج» / «11 زوجًا» — shoe-pair count. */
export const pairsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PAIR_COUNT_FORMS_AR)}`;

export const LAND_PLOT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قطعة أرض', two: 'قطعتا أرض', few: 'قطع أرض', many: 'قطعة أرض',
};

/** «3 قطع أرض» / «11 قطعة أرض» — land-plot distance count. */
export const landPlotsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, LAND_PLOT_COUNT_FORMS_AR)}`;

export const HOUSE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'بيت', two: 'بيتان', few: 'بيوت', many: 'بيتًا',
};

/** «3 بيوت» / «11 بيتًا» — house count. */
export const housesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, HOUSE_COUNT_FORMS_AR)}`;

export const VACANT_SEAT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مقعد شاغر', two: 'مقعدان شاغران',
  few: 'مقاعد شاغرة', many: 'مقعدًا شاغرًا',
};

/** «3 مقاعد شاغرة» / «11 مقعدًا شاغرًا» — vacant-seat count. */
export const vacantSeatsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, VACANT_SEAT_COUNT_FORMS_AR)}`;

export const CITIZEN_HIRED_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مواطن اشتغل', two: 'مواطنان اشتغلا',
  few: 'مواطنين اشتغلوا', many: 'مواطنًا اشتغلوا',
};

/** «3 مواطنين اشتغلوا» / «11 مواطنًا اشتغلوا» — hired count. */
export const citizensHiredCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, CITIZEN_HIRED_COUNT_FORMS_AR)}`;

export const WORKER_PAID_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'عامل', two: 'عاملين', few: 'عمال', many: 'عاملًا',
};

/** «لـ3 عمال» / «لـ2 عاملين» — paid-worker count after لـ. */
export const workersPaidCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, WORKER_PAID_COUNT_FORMS_AR)}`;

export const SHIPMENT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'شحنة', two: 'شحنتان', few: 'شحنات', many: 'شحنة',
};

/** «3 شحنات» / «11 شحنة» — shipment count. */
export const shipmentsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SHIPMENT_COUNT_FORMS_AR)}`;

export const INCOMING_SHIPMENT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'شحنة جاية', two: 'شحنتان جايتان',
  few: 'شحنات جاية', many: 'شحنة جاية',
};

/** «2 شحنتان جايتان» / «11 شحنة جاية» — incoming shipments. */
export const incomingShipmentsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, INCOMING_SHIPMENT_COUNT_FORMS_AR)}`;

export const OUTGOING_SHIPMENT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'شحنة طالعة', two: 'شحنتان طالعتان',
  few: 'شحنات طالعة', many: 'شحنة طالعة',
};

/** «2 شحنتان طالعتان» / «11 شحنة طالعة» — outgoing shipments. */
export const outgoingShipmentsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, OUTGOING_SHIPMENT_COUNT_FORMS_AR)}`;

export const WAITING_SHIPMENT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'شحنة مستنية', two: 'شحنتان مستنيتان',
  few: 'شحنات مستنية', many: 'شحنة مستنية',
};

/** «2 شحنتان مستنيتان» / «11 شحنة مستنية» — waiting shipments. */
export const waitingShipmentsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, WAITING_SHIPMENT_COUNT_FORMS_AR)}`;

export const LIVING_CITIZEN_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مواطن حي', two: 'مواطنان حيان',
  few: 'مواطنين أحياء', many: 'مواطنًا حيًا',
};

/** «3 مواطنين أحياء» / «11 مواطنًا حيًا» — living-citizen count. */
export const livingCitizensCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, LIVING_CITIZEN_COUNT_FORMS_AR)}`;

export const MARRIED_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'متزوج', two: 'متزوجان', few: 'متزوجون', many: 'متزوجًا',
};

/** «3 متزوجون» / «11 متزوجًا» — married count. */
export const marriedCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, MARRIED_COUNT_FORMS_AR)}`;

export const REGISTERED_FROM_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مسجل', two: 'مسجلين', few: 'مسجلين', many: 'مسجلًا',
};

/** «من 3 مسجلين» / «من 11 مسجلًا» — registered count after من. */
export const registeredFromCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, REGISTERED_FROM_COUNT_FORMS_AR)}`;

export const RETAINED_RECORD_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قيد محفوظ', two: 'قيدان محفوظان',
  few: 'قيود محفوظة', many: 'قيدًا محفوظًا',
};

/** «3 قيود محفوظة» / «11 قيدًا محفوظًا» — retained-record count. */
export const retainedRecordsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, RETAINED_RECORD_COUNT_FORMS_AR)}`;

export const VISA_ARRIVAL_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'وافد', two: 'وافدان', few: 'وافدين', many: 'وافدًا',
};

/** «3 وافدين» / «11 وافدًا» — visa-arrival count. */
export const visaArrivalsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, VISA_ARRIVAL_COUNT_FORMS_AR)}`;

export const INDEPENDENT_VILLAGE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قرية مستقلة', two: 'قريتان مستقلتان',
  few: 'قرى مستقلة', many: 'قرية مستقلة',
};

/** «3 قرى مستقلة» / «11 قرية مستقلة» — independent-village count. */
export const independentVillagesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, INDEPENDENT_VILLAGE_COUNT_FORMS_AR)}`;

export const PRIVATE_PLOT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قطعة خاصة', two: 'قطعتان خاصتان',
  few: 'قطع خاصة', many: 'قطعة خاصة',
};

/** «3 قطع خاصة» / «11 قطعة خاصة» — private-plot count. */
export const privatePlotsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PRIVATE_PLOT_COUNT_FORMS_AR)}`;

export const NEUTRAL_PLOT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قطعة محايدة', two: 'قطعتان محايدتان',
  few: 'قطع محايدة', many: 'قطعة محايدة',
};

/** «3 قطع محايدة» / «11 قطعة محايدة» — neutral-plot count. */
export const neutralPlotsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, NEUTRAL_PLOT_COUNT_FORMS_AR)}`;

export const PURCHASABLE_LAND_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أرض قابلة للشراء', two: 'أرضان قابلتان للشراء',
  few: 'أراضٍ قابلة للشراء', many: 'أرضًا قابلة للشراء',
};

/** «3 أراضٍ قابلة للشراء» — purchasable-land count. */
export const purchasableLandsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PURCHASABLE_LAND_COUNT_FORMS_AR)}`;

export const UNAVAILABLE_LAND_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أرض غير متاحة', two: 'أرضان غير متاحتان',
  few: 'أراضٍ غير متاحة', many: 'أرضًا غير متاحة',
};

/** «2 أرضان غير متاحتان» / «11 أرضًا غير متاحة» — blocked-land
 *  count in the bulk-buy bar. */
export const unavailableLandsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, UNAVAILABLE_LAND_COUNT_FORMS_AR)}`;

export const STEP_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'خطوة', two: 'خطوتان', few: 'خطوات', many: 'خطوة',
};

/** «3 خطوات» / «11 خطوة» — palace-distance step count. */
export const stepsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, STEP_COUNT_FORMS_AR)}`;

export const STEP_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'خطوة', two: 'خطوتين', few: 'خطوات', many: 'خطوة',
};

/** «بعد 2 خطوتين عن القصر» — step count after a preposition
 *  (oblique dual, V3.1823). */
export const stepsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, STEP_OBJECT_COUNT_FORMS_AR)}`;

export const MEN_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'رجل', two: 'رجلان', few: 'رجال', many: 'رجلًا',
};

/** «3 رجال» / «11 رجلًا» — single-men count. */
export const menCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, MEN_COUNT_FORMS_AR)}`;

export const WOMEN_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'امرأة', two: 'امرأتان', few: 'نساء', many: 'امرأة',
};

/** «3 نساء» / «11 امرأة» — single-women count. */
export const womenCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, WOMEN_COUNT_FORMS_AR)}`;

export const POSSIBLE_PAIR_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'زوج ممكن', two: 'زوجان ممكنان',
  few: 'أزواج ممكنة', many: 'زوجًا ممكنًا',
};

/** «3 أزواج ممكنة» / «11 زوجًا ممكنًا» — possible-pair count. */
export const possiblePairsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, POSSIBLE_PAIR_COUNT_FORMS_AR)}`;

export const POSSIBLE_PAIR_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'زوج ممكن', two: 'زوجين ممكنين',
  few: 'أزواج ممكنة', many: 'زوجًا ممكنًا',
};

/** «من 2 زوجين ممكنين» — possible-pair count after a preposition
 *  (oblique dual). */
export const possiblePairsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, POSSIBLE_PAIR_OBJECT_COUNT_FORMS_AR)}`;

export const SERVICE_BUILDING_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مبنى خدمة', two: 'مبنيا خدمة',
  few: 'مباني خدمة', many: 'مبنى خدمة',
};

/** «3 مباني خدمة» / «11 مبنى خدمة» — service-building count. */
export const serviceBuildingsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SERVICE_BUILDING_COUNT_FORMS_AR)}`;

export const UNIT_AFTER_BA_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'وحدة', two: 'وحدتين', few: 'وحدات', many: 'وحدة',
};

/** «بـ3 وحدات» / «بـ2 وحدتين» — unit count after بـ. */
export const unitsAfterBaCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, UNIT_AFTER_BA_COUNT_FORMS_AR)}`;

/** «اشتريت 3 وحدات» / «بيع 2 وحدتين» — unit count as verb
 *  object or after a verbal noun (oblique dual). */
export const unitsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, UNIT_AFTER_BA_COUNT_FORMS_AR)}`;

/** «يحتاج 2 وحدتي قمح» — object unit count governing the
 *  resource name after it (V3.2011): oblique dual drops its ن
 *  in idafa («وحدتين قمح» was wrong), other counts unchanged. */
export const unitsObjectOfAr = (n: number, nameAr: string): string =>
  n === 2 ? `2 وحدتي ${nameAr}` : `${unitsObjectCountAr(n)} ${nameAr}`;

export const TYPE_AFTER_ILA_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'نوع', two: 'نوعين', few: 'أنواع', many: 'نوعًا',
};

/** «إلى 3 أنواع» / «إلى 2 نوعين» — type count after إلى. */
export const typesAfterIlaCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, TYPE_AFTER_ILA_COUNT_FORMS_AR)}`;

export const TOOL_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أداة', two: 'أداتان', few: 'أدوات', many: 'أداة',
};

/** «3 أدوات» / «11 أداة» — tool-output count. */
export const toolsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, TOOL_COUNT_FORMS_AR)}`;

export const MEAL_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'وجبة', two: 'وجبتان', few: 'وجبات', many: 'وجبة',
};

/** «3 وجبات» / «11 وجبة» — meal-output count. */
export const mealsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, MEAL_COUNT_FORMS_AR)}`;

export const DRINK_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مشروب', two: 'مشروبان', few: 'مشروبات', many: 'مشروبًا',
};

/** «3 مشروبات» / «11 مشروبًا» — drink-output count. */
export const drinksCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, DRINK_COUNT_FORMS_AR)}`;

/** «5 إقامات دائمة» / «2 إقامتان مؤقتتان» — stay count with kind. */
export const staysCountAr = (n: number, kind: 'دائمة' | 'مؤقتة'): string =>
  `${n} ${countedNounAr(n, {
    one: `إقامة ${kind}`,
    two: kind === 'دائمة' ? 'إقامتان دائمتان' : 'إقامتان مؤقتتان',
    few: `إقامات ${kind}`,
    many: `إقامة ${kind}`,
  })}`;

export const SHOE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'حذاء', two: 'حذاءان', few: 'أحذية', many: 'حذاءً',
};

/** «3 أحذية» / «11 حذاءً» — shoe count. */
export const shoesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SHOE_COUNT_FORMS_AR)}`;

export const TRAVELER_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مسافر', two: 'مسافران', few: 'مسافرين', many: 'مسافرًا',
};

/** «3 مسافرين» / «11 مسافرًا» — visa traveler count. */
export const travelersCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, TRAVELER_COUNT_FORMS_AR)}`;

export const HOUR_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'ساعة', two: 'ساعتان', few: 'ساعات', many: 'ساعة',
};

/** «3 ساعات» / «11 ساعة» — hour count. */
export const hoursCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, HOUR_COUNT_FORMS_AR)}`;

export const HOUR_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'ساعة', two: 'ساعتين', few: 'ساعات', many: 'ساعة',
};

/** «غبت 2 ساعتين» — hour count as verb object
 *  (oblique dual, V3.1848). */
export const hoursObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, HOUR_OBJECT_COUNT_FORMS_AR)}`;

export const MINUTE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'دقيقة', two: 'دقيقتان', few: 'دقائق', many: 'دقيقة',
};

/** «5 دقائق» / «11 دقيقة» — minute count. */
export const minutesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, MINUTE_COUNT_FORMS_AR)}`;

export const MINUTE_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'دقيقة', two: 'دقيقتين', few: 'دقائق', many: 'دقيقة',
};

/** «لعبت 2 دقيقتين» — minute count as verb object
 *  (oblique dual, V3.1844). */
export const minutesObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, MINUTE_OBJECT_COUNT_FORMS_AR)}`;

export const SINCE_MINUTE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'دقيقة', two: 'دقيقتين', few: 'دقائق', many: 'دقيقة',
};

/** «منذ 5 دقائق» / «منذ دقيقتين» — minute count after منذ/قبل/بعد. */
export const sinceMinutesCountAr = (n: number): string =>
  n === 2 ? 'دقيقتين' : `${n} ${countedNounAr(n, SINCE_MINUTE_COUNT_FORMS_AR)}`;

export const SECOND_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'ثانية', two: 'ثانيتان', few: 'ثوانٍ', many: 'ثانية',
};

/** «3 ثوانٍ» / «11 ثانية» — second count. */
export const secondsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SECOND_COUNT_FORMS_AR)}`;

export const SECOND_REMAINING_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'ثانية متبقية', two: 'ثانيتان متبقيتان',
  few: 'ثوانٍ متبقية', many: 'ثانية متبقية',
};

/** «3 ثوانٍ متبقية» / «ثانيتان متبقيتان» — remaining seconds. */
export const secondsRemainingCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SECOND_REMAINING_COUNT_FORMS_AR)}`;

export const WAITER_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'منتظر', two: 'منتظران', few: 'منتظرين', many: 'منتظرًا',
};

/** «3 منتظرين» / «11 منتظرًا» — waiting-candidate count. */
export const waitersCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, WAITER_COUNT_FORMS_AR)}`;

export const SON_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'ابن', two: 'ابنان', few: 'أبناء', many: 'ابنًا',
};

/** «3 أبناء» / «11 ابنًا» — sons count. */
export const sonsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SON_COUNT_FORMS_AR)}`;

export const SINGLE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أعزب/عزباء', two: 'أعزبان/عزباوان',
  few: 'عزّاب/عازبات', many: 'أعزبًا/عزباءً',
};

/** «3 عزّاب/عازبات» / «11 أعزبًا/عزباءً» — singles count. */
export const singlesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SINGLE_COUNT_FORMS_AR)}`;

export const AD_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'إعلان', two: 'إعلانان', few: 'إعلانات', many: 'إعلانًا',
};

/** «3 إعلانات» / «11 إعلانًا» — private-ad count. */
export const adsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, AD_COUNT_FORMS_AR)}`;

export const RESUME_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'سيرة', two: 'سيرتان', few: 'سير', many: 'سيرةً',
};

/** «3 سير» / «11 سيرةً» — active resume count. */
export const resumesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, RESUME_COUNT_FORMS_AR)}`;

/** «3 سير ذاتية تنتظر» — resumes waiting, adjective+verb agree. */
export const resumesWaitingCountAr = (n: number): string =>
  n === 2
    ? '2 سيرتان ذاتيتان تنتظران'
    : `${resumesCountAr(n)} ذاتية تنتظر`;

/** «3 وحدات» / «0.6 وحدة» — unit count, fraction singular. */
export const unitsOrFractionCountAr = (n: number): string =>
  Number.isInteger(n) ? unitsCountAr(n) : `${n} وحدة`;

export const TYPE_AFTER_MIN_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'نوع', two: 'نوعين', few: 'أنواع', many: 'نوعًا',
};

/** «من 3 أنواع» / «من 2 نوعين» — type count after من. */
export const typesAfterMinCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, TYPE_AFTER_MIN_COUNT_FORMS_AR)}`;

/** «3 نسمات» / «11 نسمة» — soul (نسمة) count. */
export const soulsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SOUL_COUNT_FORMS_AR)}`;

export const SOUL_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'نسمة', two: 'نسمتين', few: 'نسمات', many: 'نسمة',
};

/** «ازداد شعبك 2 نسمتين» — soul amount after a verb
 *  (oblique dual, V3.1928). */
export const soulsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SOUL_OBJECT_COUNT_FORMS_AR)}`;

/** «تمّت 3 زيجات» / «تمّ 2 زواجان» — marriages done, verb agrees. */
export const marriagesDoneCountAr = (n: number): string =>
  n === 2 || (n % 100 >= 11 && n % 100 <= 99)
    ? `تمّ ${marriagesCountAr(n)}`
    : `تمّت ${marriagesCountAr(n)}`;

/** «3 أيام» / «0.6 يوم» — day count, fraction singular. */
export const daysOrFractionCountAr = (n: number): string =>
  Number.isInteger(n) ? daysCountAr(n) : `${n} يوم`;

export const KINGDOM_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مملكة', two: 'مملكتان', few: 'ممالك', many: 'مملكة',
};

/** «3 ممالك» / «11 مملكة» — registered-kingdom count. */
export const kingdomsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, KINGDOM_COUNT_FORMS_AR)}`;

export const OTHER_KINGDOM_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مملكة أخرى', two: 'مملكتان أخريان',
  few: 'ممالك أخرى', many: 'مملكة أخرى',
};

/** «2 مملكتان أخريان» / «3 ممالك أخرى» — other-kingdom count. */
export const otherKingdomsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, OTHER_KINGDOM_COUNT_FORMS_AR)}`;

export const EMBASSY_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'سفارة', two: 'سفارتان', few: 'سفارات', many: 'سفارة',
};

/** «3 سفارات» / «11 سفارة» — active-embassy count. */
export const embassiesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, EMBASSY_COUNT_FORMS_AR)}`;

export const WAITING_REQUEST_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'طلب مستني', two: 'طلبان مستنيان',
  few: 'طلبات مستنية', many: 'طلبًا مستنيًا',
};

/** «2 طلبان مستنيان» / «3 طلبات مستنية» — waiting-request count. */
export const waitingRequestsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, WAITING_REQUEST_COUNT_FORMS_AR)}`;

export const ACTIVE_EMBASSY_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'سفارة نشطة', two: 'سفارتان نشطتان',
  few: 'سفارات نشطة', many: 'سفارة نشطة',
};

/** «2 سفارتان نشطتان» / «3 سفارات نشطة» — active-embassy count. */
export const activeEmbassiesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, ACTIVE_EMBASSY_COUNT_FORMS_AR)}`;

export const SUSPENDED_EMBASSY_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'سفارة موقوفة', two: 'سفارتان موقوفتان',
  few: 'سفارات موقوفة', many: 'سفارة موقوفة',
};

/** «2 سفارتان موقوفتان» / «3 سفارات موقوفة» — suspended count. */
export const suspendedEmbassiesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SUSPENDED_EMBASSY_COUNT_FORMS_AR)}`;

export const NON_DISSOLVED_EMBASSY_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'سفارة غير منحلّة', two: 'سفارتان غير منحلّتين',
  few: 'سفارات غير منحلّة', many: 'سفارة غير منحلّة',
};

/** «4 سفارات غير منحلّة» — non-dissolved embassy cap count. */
export const nonDissolvedEmbassiesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, NON_DISSOLVED_EMBASSY_COUNT_FORMS_AR)}`;

export const POINT_AFTER_BA_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'نقطة', two: 'نقطتين', few: 'نقاط', many: 'نقطة',
};

/** «بـ3 نقاط» / «بـ2 نقطتين» — point count after بـ. */
export const pointsAfterBaCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, POINT_AFTER_BA_COUNT_FORMS_AR)}`;

/** «+3 نقاط» / «-2 نقطتين» — signed point change amount. */
export const pointsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, POINT_AFTER_BA_COUNT_FORMS_AR)}`;

export const MOSQUE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مسجد', two: 'مسجدان', few: 'مساجد', many: 'مسجدًا',
};

/** «3 مساجد» / «11 مسجدًا» — mosque count. */
export const mosquesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, MOSQUE_COUNT_FORMS_AR)}`;

export const WORSHIPPER_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مصلي', two: 'مصليان', few: 'مصلين', many: 'مصليًا',
};

/** «24 مصليًا» / «0 مصلي» — worshipper capacity count
 *  (V3.1946; a fixed «مصليًا» misread zero and 100+ totals). */
export const worshippersCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, WORSHIPPER_COUNT_FORMS_AR)}`;

export const DIAMOND_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'ماسة', two: 'ماستان', few: 'ماسات', many: 'ماسةً',
};

/** «3 ماسات» / «11 ماسةً» — diamond count. */
export const diamondsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, DIAMOND_COUNT_FORMS_AR)}`;

/** V3.2766: goal reward face — plain diamonds, no redundant
 *  numeral before the dual («+ماستان», not «+2 ماستان
 *  مسجلتان»). */
export const diamondsRewardAr = (n: number): string =>
  n === 2 ? 'ماستان' : n === 1 ? 'ماسة' : diamondsCountAr(n);

export const COIN_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'عملة', two: 'عملتان', few: 'عملات', many: 'عملةً',
};

/** «2 عملتان» / «5 عملات» / «11 عملةً» — royal coin count. */
export const coinsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, COIN_COUNT_FORMS_AR)}`;

export const ROYAL_COIN_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'عملة ملكية', two: 'عملتان ملكيتان',
  few: 'عملات ملكية', many: 'عملةً ملكية',
};

/** «2 عملتان ملكيتان» — royal coin count with its adjective. */
export const royalCoinsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, ROYAL_COIN_COUNT_FORMS_AR)}`;

export const REGISTERED_DIAMOND_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'ماسة مسجلة', two: 'ماستان مسجلتان',
  few: 'ماسات مسجلة', many: 'ماسةً مسجلة',
};

/** «3 ماسات مسجلة» / «20 ماسةً مسجلة» — registered diamond count. */
export const registeredDiamondsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, REGISTERED_DIAMOND_COUNT_FORMS_AR)}`;

export const MONTH_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'شهرًا', two: 'شهرين', few: 'أشهر', many: 'شهرًا',
};

/** «3 أشهر» / «شهرين» — month duration amount. */
export const monthsObjectCountAr = (n: number): string =>
  n === 2 ? 'شهرين' : `${n} ${countedNounAr(n, MONTH_OBJECT_COUNT_FORMS_AR)}`;

/** «3 أشهر» / «0.5 شهر» — month count, fraction singular. */
export const monthsOrFractionCountAr = (n: number): string =>
  Number.isInteger(n) ? monthsCountAr(n) : `${n} شهر`;

/** «من 3 أشهر» / «من شهرين» — month count after من. */
export const sinceMonthsOrFractionCountAr = (n: number): string =>
  Number.isInteger(n) ? sinceMonthsCountAr(n) : `${n} شهر`;

export const SHOP_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'محل', two: 'محلان', few: 'محلات', many: 'محلًا',
};

/** «محلان» / «3 محلات» / «11 محلًا» — linked shop count; the
 *  dual stands alone, no numeral before it (V3.1968). */
export const shopsCountAr = (n: number): string =>
  n === 2 ? 'محلان' : `${n} ${countedNounAr(n, SHOP_COUNT_FORMS_AR)}`;

export const WAREHOUSE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مخزن', two: 'مخزنان', few: 'مخازن', many: 'مخزنًا',
};

/** «2 مخزنان» / «3 مخازن» / «11 مخزنًا» — linked warehouse count. */
export const warehousesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, WAREHOUSE_COUNT_FORMS_AR)}`;

export const STAR_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'نجمة', two: 'نجمتان', few: 'نجوم', many: 'نجمةً',
};

/** «2 نجمتان» / «3 نجوم» / «2.5 نجمة» — kingdom-star count
 *  (0..5 in half steps), fraction singular. */
export const starsOrFractionCountAr = (n: number): string =>
  Number.isInteger(n)
    ? `${n} ${countedNounAr(n, STAR_COUNT_FORMS_AR)}`
    : `${n} نجمة`;

export const INDIVIDUAL_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'فرد', two: 'فردان', few: 'أفراد', many: 'فردًا',
};

/** «2 فردان» / «3 أفراد» / «11 فردًا» — count with its
 *  individual noun (unmet-food households face). */
export const individualsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, INDIVIDUAL_COUNT_FORMS_AR)}`;

export const CLOTHES_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'لبس', two: 'لبسان', few: 'ملابس', many: 'لبسًا',
};

/** «2 لبسان» / «3 ملابس» / «11 لبسًا» — clothing count. */
export const clothesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, CLOTHES_COUNT_FORMS_AR)}`;

export const PRIZE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'جائزة', two: 'جائزتان', few: 'جوائز', many: 'جائزة',
};

/** «2 جائزتان» / «3 جوائز» / «11 جائزة» — ready prize count. */
export const prizesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PRIZE_COUNT_FORMS_AR)}`;

export const MONTHLY_PRIZE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'جائزة شهرية', two: 'جائزتان شهريتان',
  few: 'جوائز شهرية', many: 'جائزة شهرية',
};

/** «2 جائزتان شهريتان» / «3 جوائز شهرية» — monthly prize count. */
export const monthlyPrizesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, MONTHLY_PRIZE_COUNT_FORMS_AR)}`;

export const READY_REFERRAL_PRIZE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'جائزة إحالة جاهزة', two: 'جائزتا إحالة جاهزتان',
  few: 'جوائز إحالة جاهزة', many: 'جائزة إحالة جاهزة',
};

/** «2 جائزتا إحالة جاهزتان» / «3 جوائز إحالة جاهزة» — ready
 *  referral prize count. */
export const readyReferralPrizesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, READY_REFERRAL_PRIZE_COUNT_FORMS_AR)}`;

export const OLD_FRIEND_PRIZE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'جائزة صديق قديمة جاهزة', two: 'جائزتا صديق قديمتان جاهزتان',
  few: 'جوائز صديق قديمة جاهزة', many: 'جائزة صديق قديمة جاهزة',
};

/** «2 جائزتا صديق قديمتان جاهزتان» / «3 جوائز صديق قديمة جاهزة» — ready old
 *  friend prize count. */
export const oldFriendPrizesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, OLD_FRIEND_PRIZE_COUNT_FORMS_AR)}`;

export const FIGURE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'شكل', two: 'شكلان', few: 'أشكال', many: 'شكلًا',
};

/** «2 شكلان» / «36 شكلًا» — visible-figure count. */
export const figuresCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, FIGURE_COUNT_FORMS_AR)}`;

export const RELATIVE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قريب', two: 'قريبان', few: 'أقارب', many: 'قريبًا',
};

/** «2 قريبان» / «3 أقارب» / «11 قريبًا» — relative count. */
export const relativesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, RELATIVE_COUNT_FORMS_AR)}`;

/** «1 قريب يسكن بيتًا آخر» / «2 قريبان يسكنان» — kin living
 *  outside the household, noun and verb agreeing. */
export const relativesLivingAr = (n: number): string =>
  `${relativesCountAr(n)} ${countedVerbAr(n, 'يسكن', 'يسكنان', 'يسكنون')} بيتًا آخر`;

export const DECEASED_RELATIVE_FORMS_AR: CountNounFormsAr = {
  one: 'متوفى', two: 'متوفيان', few: 'متوفون', many: 'متوفى',
};

/** «2 قريبان متوفيان في السجل» / «3 أقارب متوفون» — deceased
 *  kin count with agreeing adjective. */
export const relativesDeceasedAr = (n: number): string =>
  `${relativesCountAr(n)} ${countedNounAr(n, DECEASED_RELATIVE_FORMS_AR)} في السجل`;

export const MISSED_INSTALLMENT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قسط فات', two: 'قسطان فاتا',
  few: 'أقساط فاتت', many: 'قسطًا فات',
};

/** «2 قسطان فاتا» / «3 أقساط فاتت» — missed-installment count. */
export const missedInstallmentsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, MISSED_INSTALLMENT_COUNT_FORMS_AR)}`;

export const INSTALLMENT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قسط', two: 'قسطان', few: 'أقساط', many: 'قسطًا',
};

/** «2 قسطان» / «3 أقساط» — installment count. */
export const installmentsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, INSTALLMENT_COUNT_FORMS_AR)}`;

export const INSTALLMENT_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قسط', two: 'قسطين', few: 'أقساط', many: 'قسطًا',
};

/** «من 2 قسطين» / «من 3 أقساط» — installment count after a
 *  preposition (oblique dual, V3.1885). */
export const installmentsObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, INSTALLMENT_OBJECT_COUNT_FORMS_AR)}`;

export const ACTION_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'فعل', two: 'فعلان', few: 'أفعال', many: 'فعلًا',
};

/** «2 فعلان» / «3 أفعال» — management-action count. */
export const actionsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, ACTION_COUNT_FORMS_AR)}`;

export const RESOURCE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مورد', two: 'موردان', few: 'موارد', many: 'موردًا',
};

/** «2 موردان» / «3 موارد» — collected-resource count. */
export const resourcesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, RESOURCE_COUNT_FORMS_AR)}`;

export const PLAYER_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'لاعب', two: 'لاعبان', few: 'لاعبين', many: 'لاعبًا',
};

/** «2 لاعبان» / «3 لاعبين» — trade-player count. */
export const playersCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PLAYER_COUNT_FORMS_AR)}`;

export const PAGE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'صفحة', two: 'صفحتان', few: 'صفحات', many: 'صفحة',
};

/** «2 صفحتان» / «3 صفحات» — page count. */
export const pagesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PAGE_COUNT_FORMS_AR)}`;

export const PAGE_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'صفحة', two: 'صفحتين', few: 'صفحات', many: 'صفحة',
};

/** «من 2 صفحتين» — page count after a preposition (V3.1863). */
export const pagesObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PAGE_OBJECT_COUNT_FORMS_AR)}`;

export const VOTE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'صوت', two: 'صوتان', few: 'أصوات', many: 'صوتًا',
};

/** «2 صوتان» / «11 صوتًا» — election-vote count (V3.1852). */
export const votesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, VOTE_COUNT_FORMS_AR)}`;
export const VOTE_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'صوت', two: 'صوتين', few: 'أصوات', many: 'صوتًا',
};

/** «من 2 صوتين» / «11 صوتًا» — vote count after a
 *  preposition (oblique dual, V3.1880). */
export const votesObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, VOTE_OBJECT_COUNT_FORMS_AR)}`;

export const VOTER_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'ناخب بالغ', two: 'ناخبان بالغان',
  few: 'ناخبين بالغين', many: 'ناخبًا بالغًا',
};

/** «2 ناخبان بالغان» / «11 ناخبًا بالغًا» — adult-voter count. */
export const votersCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, VOTER_COUNT_FORMS_AR)}`;

export const NOBLE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'نبيل/مالك', two: 'نبيلان/مالكان',
  few: 'نبلاء/ملاك', many: 'نبيلًا/مالكًا',
};

/** «2 نبيلان/مالكان» / «3 نبلاء/ملاك» — noble/owner count. */
export const noblesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, NOBLE_COUNT_FORMS_AR)}`;

export const VILLAGE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قرية', two: 'قريتان', few: 'قرى', many: 'قرية',
};

/** «2 قريتان» / «3 قرى» / «11 قرية» — joined-village count (V3.1861). */
export const villagesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, VILLAGE_COUNT_FORMS_AR)}`;

export const PROVINCE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'ولاية', two: 'ولايتان', few: 'ولايات', many: 'ولاية',
};

/** «2 ولايتان» / «3 ولايات» / «11 ولاية» — province count (V3.1925). */
export const provincesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PROVINCE_COUNT_FORMS_AR)}`;

export const SERVICE_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'خدمة', two: 'خدمتان', few: 'خدمات', many: 'خدمة',
};

/** «2 خدمتان» / «5 خدمات» / «11 خدمة» — service count (V3.1861). */
export const servicesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SERVICE_COUNT_FORMS_AR)}`;
export const SERVICE_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'خدمة', two: 'خدمتين', few: 'خدمات', many: 'خدمة',
};

/** «من 2 خدمتين» / «11 خدمة» — service count after a
 *  preposition (oblique dual, V3.1880). */
export const servicesObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SERVICE_OBJECT_COUNT_FORMS_AR)}`;

export const LETTER_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'حرف', two: 'حرفان', few: 'حروف', many: 'حرفًا',
};

/** «2 حرفان» / «3 حروف» / «40 حرفًا» — name-length count (V3.1874). */
export const lettersCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, LETTER_COUNT_FORMS_AR)}`;

export const LETTER_OBJECT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'حرف', two: 'حرفين', few: 'حروف', many: 'حرفًا',
};

/** «من 2 حرفين» / «من 40 حرفًا» — letter count after «من». */
export const lettersObjectCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, LETTER_OBJECT_COUNT_FORMS_AR)}`;

export const POSITION_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'موضع', two: 'موضعان', few: 'مواضع', many: 'موضعًا',
};

/** «2 موضعان» / «3 مواضع» / «11 موضعًا» — stock-position count (V3.1939). */
export const positionsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, POSITION_COUNT_FORMS_AR)}`;

export const BATCH_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'دفعة', two: 'دفعتان', few: 'دفعات', many: 'دفعة',
};

/** «2 دفعتان» / «3 دفعات» / «11 دفعة» — ledger-batch count (V3.1939). */
export const batchesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, BATCH_COUNT_FORMS_AR)}`;

export const RESERVATION_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'حجز', two: 'حجزان', few: 'حجوزات', many: 'حجزًا',
};

/** «2 حجزان» / «3 حجوزات» / «11 حجزًا» — reservation count (V3.1939). */
export const reservationsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, RESERVATION_COUNT_FORMS_AR)}`;

export const OWNER_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مالك حقيقي', two: 'مالكان حقيقيان',
  few: 'ملاك حقيقيون', many: 'مالكًا حقيقيًا',
};

/** «2 مالكان حقيقيان» / «3 ملاك حقيقيون» — real-owner count (V3.1951). */
export const ownersCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, OWNER_COUNT_FORMS_AR)}`;

export const GUARD_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'حارس', two: 'حارسان', few: 'حراس', many: 'حارسًا',
};

/** «2 حارسان» / «3 حراس» — palace-guard count (V3.1952). */
export const guardsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, GUARD_COUNT_FORMS_AR)}`;

export const ADJACENT_SEA_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'بحر مجاور', two: 'بحران مجاوران',
  few: 'بحار مجاورة', many: 'بحرًا مجاورًا',
};

/** «2 بحران مجاوران» / «3 بحار مجاورة» — adjacent-sea count
 *  for the sea inspector bonus line (V3.1984). */
export const adjacentSeasCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, ADJACENT_SEA_COUNT_FORMS_AR)}`;

export const SINGLE_ADULT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'أعزب بالغ', two: 'أعزبان بالغان',
  few: 'عزاب بالغين', many: 'أعزبًا بالغًا',
};

/** «2 أعزبان بالغان» / «5 عزاب بالغين» — single-adult count
 *  for the marriage-office total line (V3.2007). */
export const singleAdultsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, SINGLE_ADULT_COUNT_FORMS_AR)}`;
