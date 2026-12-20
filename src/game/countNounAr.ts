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

export const CITIZEN_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مواطن', two: 'مواطنان', few: 'مواطنين', many: 'مواطنًا',
};

export const TIMES_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'مرة', two: 'مرتان', few: 'مرات', many: 'مرة',
};

/** «5 مواطنين» / «11 مواطنًا» — count with its citizen noun. */
export const citizensCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, CITIZEN_COUNT_FORMS_AR)}`;

/** «5 مرات» / «11 مرة» — count with its times noun. */
export const timesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, TIMES_COUNT_FORMS_AR)}`;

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

export const PLOT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'قطعة', two: 'قطعتان', few: 'قطع', many: 'قطعة',
};

/** «3 قطع» / «11 قطعة» — count with its land-plot noun. */
export const plotsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, PLOT_COUNT_FORMS_AR)}`;

export const ALLY_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'حليف', two: 'حليفان', few: 'حلفاء', many: 'حليفًا',
};

/** «3 حلفاء» / «11 حليفًا» — count with its ally noun. */
export const alliesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, ALLY_COUNT_FORMS_AR)}`;

export const CONTRACT_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'عقد', two: 'عقدان', few: 'عقود', many: 'عقدًا',
};

/** «5 وحدات» / «11 وحدة» — count with its unit noun. */
export const unitsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, UNIT_COUNT_FORMS_AR)}`;

/** «3 عقود» / «11 عقدًا» — count with its contract noun. */
export const contractsCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, CONTRACT_COUNT_FORMS_AR)}`;

export const WORKER_COUNT_FORMS_AR: CountNounFormsAr = {
  one: 'عامل', two: 'عاملان', few: 'عمال', many: 'عاملًا',
};

/** «3 عمال» / «11 عاملًا» — count with its worker noun. */
export const workersCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, WORKER_COUNT_FORMS_AR)}`;
