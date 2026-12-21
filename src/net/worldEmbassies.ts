import { borderDistance, isValidCampCube } from '../game/arrivalCamp';
import { embassiesCountAr, monthsCountAr, requestsCountAr, seatsCountAr, seatsObjectCountAr } from '../game/countNounAr';
import { findPalaceCube } from '../game/production';
import { PROVINCE_COLORS } from '../game/provinces';
import type { Cube, EmbassyPlotMarker } from '../game/types';
import type { QueryDocumentSnapshot } from 'firebase/firestore';
import { collectAllCursorPages } from './cursorPages';
import { getFirebaseServices, isOnlineWorldEnabled } from './firebase';
import { encodePalaceMoney, palaceSilver } from './marketCurrency';
import { getWorldEpochDay } from './worldBourse';
import {
  makeEmbassyAgreementId,
  MAX_EMBASSY_AGREEMENTS_PER_KINGDOM,
  MAX_KINGDOM_NAME_LENGTH,
  sanitizeDisplayText,
  type EmbassyAgreement,
  type EmbassyPaymentDoc,
  type EmbassyStatus,
} from './worldTypes';

/** V3.441 AUD-18: page size for embassy agreement reads, not a cap. */
export const EMBASSY_AGREEMENTS_PAGE_SIZE = 100;
export const EMBASSY_MIN_PRICE = 100;
export const EMBASSY_MAX_PRICE = 100000;
export const EMBASSY_BASE_MONTHLY_FEE = 250;
export const EMBASSY_SUSPEND_ARREARS = 2;
export const EMBASSY_DISSOLVE_ARREARS = 3;

export function getWorldEpochMonth(nowMs = Date.now()): number {
  return Math.floor(getWorldEpochDay(nowMs) / 30);
}

/**
 * Owner law (2026-12-05 23:28, embassy panel screenshot): EVERY refusal
 * names its REAL reason — the S7 reason vocabulary extended to world
 * actions. The acceptance path used to throw bare NOT_FOUND /
 * INVALID_STATE codes into one generic «تعذر قبول اقتراح السفارة», so
 * the king could not tell a stale panel from a full embassy quota.
 * The pure checkers below enumerate EVERY acceptance/rejection
 * precondition and return the named reason for the one that fails;
 * the Firestore functions thread that reason out of the transaction
 * (EMBASSY_REFUSAL:-prefixed Error) instead of swallowing it.
 */
export type EmbassyGateCheck = { ok: true } | { ok: false; reasonAr: string };

const EMBASSY_REFUSAL_PREFIX = 'EMBASSY_REFUSAL:';

function embassyRefusalError(reasonAr: string): Error {
  return new Error(EMBASSY_REFUSAL_PREFIX + reasonAr);
}

function embassyRefusalReasonAr(err: unknown): string | null {
  const msg = err instanceof Error ? err.message : '';
  return msg.startsWith(EMBASSY_REFUSAL_PREFIX)
    ? msg.slice(EMBASSY_REFUSAL_PREFIX.length)
    : null;
}

/**
 * Every precondition for ACCEPTING an embassy proposal, in the order
 * the transaction has always enforced them (slots first, as before):
 *  1. the host's other non-dissolved embassies are below the 4-slot cap;
 *  2. the agreement still exists;
 *  3. the caller really is its host;
 *  4. it is still pending (not already accepted / suspended / dissolved).
 * A suitable free plot IS a precondition of approval, enforced
 * separately by embassyApprovalPlotGate in approveEmbassyProposal
 * BEFORE activation (V3.273): with no suitable land the proposal
 * stays pending and no consideration is deducted. This checker
 * alone passing never activates an embassy.
 */
export function checkEmbassyAcceptance(
  agreement: EmbassyAgreement | null,
  hostUid: string,
  otherNonDissolvedCount: number
): EmbassyGateCheck {
  if (otherNonDissolvedCount >= MAX_EMBASSY_AGREEMENTS_PER_KINGDOM) {
    return {
      ok: false,
      reasonAr: `بلغت الحد الأقصى (${MAX_EMBASSY_AGREEMENTS_PER_KINGDOM}) من السفارات — حلّ سفارة\nقائمة أولًا ثم اقبل هذا الطلب`,
    };
  }
  if (!agreement) {
    return {
      ok: false,
      reasonAr: 'طلب السفارة هذا لم يعد موجودًا — ربما سُحب\nأو حُسم من جهاز آخر؛\nحدّث اللوحة',
    };
  }
  if (agreement.hostUid !== hostUid) {
    return {
      ok: false,
      reasonAr: 'هذا الطلب موجّه إلى مملكة أخرى — لست أنت\nالمضيف المطلوب قبوله',
    };
  }
  if (agreement.status === 'active') {
    return {
      ok: false,
      reasonAr: 'هذه السفارة قائمة بالفعل — قُبل الطلب سابقًا',
    };
  }
  if (agreement.status === 'suspended') {
    return {
      ok: false,
      reasonAr: 'هذه السفارة قائمة لكنها معلّقة لمتأخرات الرسوم — قُبل الطلب سابقًا',
    };
  }
  if (agreement.status !== 'pending') {
    return {
      ok: false,
      reasonAr: 'هذا الطلب منتهٍ — رُفض أو حُلّت السفارة،\nفلا يمكن قبوله الآن',
    };
  }
  return { ok: true };
}

/** Every precondition for REJECTING a proposal (same panel, same law). */
export function checkEmbassyRejection(
  agreement: EmbassyAgreement | null,
  hostUid: string
): EmbassyGateCheck {
  if (!agreement) {
    return {
      ok: false,
      reasonAr: 'طلب السفارة هذا لم يعد موجودًا — ربما سُحب\nأو حُسم من جهاز آخر؛\nحدّث اللوحة',
    };
  }
  if (agreement.hostUid !== hostUid) {
    return {
      ok: false,
      reasonAr: 'هذا الطلب موجّه إلى مملكة أخرى — لست أنت\nالمضيف المطلوب رفضه',
    };
  }
  if (agreement.status !== 'pending') {
    return {
      ok: false,
      reasonAr: 'هذا الطلب لم يعد معلّقًا — حُسم من قبل،\nفلا يمكن رفضه الآن',
    };
  }
  return { ok: true };
}

/**
 * Element N1.1 & Harden N1:
 * Pure embassy monthly fee formula:
 * round(250 * clamp(worldInflationIndex, 50, 300) / 100)
 * -> at 80: 200, at 100: 250, at 120: 300.
 */
export function computeEmbassyFee(worldInflationIndex: number): number {
  const safe = Number.isFinite(worldInflationIndex) ? worldInflationIndex : 100;
  const clamped = Math.max(50, Math.min(300, safe));
  return Math.round((EMBASSY_BASE_MONTHLY_FEE * clamped) / 100);
}

/**
 * Element N1.1 & Harden N1:
 * Validity check for an embassy plot cube reusing Prompt 7 camp rules + Prompts 4/5/7 locks:
 * - king-owned ('player') LAND cube (not sea)
 * - not rocky
 * - no theme in either slot
 * - not the palace cube
 * - NOT bank-collateral-locked (Prompt 5)
 * - NOT the arrival-camp cube (Prompt 7)
 * - NOT privately owned (Prompt 4)
 * - NOT already designated to another embassy plot
 */
export function isValidEmbassyPlotCube(
  cube: Cube | undefined,
  palaceCubeId: number | null,
  campCubeId: number | null = null,
  occupiedEmbassyCubeIds?: ReadonlySet<number>
): boolean {
  if (!isValidCampCube(cube, palaceCubeId, occupiedEmbassyCubeIds)) return false;
  if (!cube) return false;
  if (campCubeId !== null && cube.id === campCubeId) return false;
  return true;
}

/**
 * Element N1.1 & Harden N1:
 * Picks the host's free owned LAND cube nearest his border (tie-break: lowest cube.id).
 * Returns null if no valid plot cube exists.
 */
export function pickEmbassyPlotCube(
  cubes: Cube[],
  campCubeId: number | null = null,
  occupiedEmbassyCubeIds?: ReadonlySet<number>
): Cube | null {
  const palace = findPalaceCube(cubes);
  const palaceCubeId = palace ? palace.id : null;

  let best: Cube | null = null;
  let bestBorder = Infinity;

  for (let i = 0; i < cubes.length; i++) {
    const c = cubes[i];
    if (!isValidEmbassyPlotCube(c, palaceCubeId, campCubeId, occupiedEmbassyCubeIds)) {
      continue;
    }
    const bd = borderDistance(c);
    if (bd < bestBorder || (bd === bestBorder && (!best || c.id < best.id))) {
      bestBorder = bd;
      best = c;
    }
  }

  return best;
}

/**
 * V3.273: approval gate — an embassy consideration is paid for
 * allocation + hosting, so approval must not activate an agreement
 * claiming an allocation when the host has no suitable free plot.
 * Refusal keeps the proposal pending with the real reason named.
 */
export function embassyApprovalPlotGate(
  cubes: Cube[],
  campCubeId: number | null,
  existingPlots: readonly EmbassyPlotMarker[]
): { ok: true; cube: Cube } | { ok: false; reasonAr: string } {
  const occupied = new Set<number>(existingPlots.map((p) => p.cubeId));
  const cube = pickEmbassyPlotCube(cubes, campCubeId, occupied);
  if (!cube) {
    return {
      ok: false,
      reasonAr:
        'لا توجد أرض فارغة مناسبة لتخصيصها للسفارة في مملكتك\n— الطلب يفضل معلّقًا لحد ما تتوفر أرض،\nومفيش مقابل هيتخصم',
    };
  }
  return { ok: true, cube };
}

/**
 * Element N1.5:
 * Returns set of partner UIDs with an ACTIVE embassy agreement (suspended/pending/dissolved excluded).
 */
export function getActiveAlliedUids(
  agreements: readonly EmbassyAgreement[],
  myUid: string | null
): Set<string> {
  const set = new Set<string>();
  if (!myUid) return set;
  for (const ag of agreements) {
    if (ag.status !== 'active') continue;
    if (ag.hostUid === myUid) set.add(ag.guestUid);
    else if (ag.guestUid === myUid) set.add(ag.hostUid);
  }
  return set;
}

/**
 * V3.302: one honest alliance view. An embassy is a bilateral
 * request/approval/hosting agreement whose only privilege is in the
 * shared player market while ACTIVE. It is not a collective political
 * alliance: no defence, land transfer, voting, decrees, sanctions or
 * expulsion exist, and bilateral embassies never prove the separate
 * "alliance of more than 3 players" goal. The guest pays the monthly
 * fee to the People's Palace; the host receives only the one-time
 * allocation/hosting consideration, collected separately.
 */
export interface EmbassyAllianceView {
  pendingCount: number;
  activeCount: number;
  suspendedCount: number;
  nonDissolvedCount: number;
  currentFeeGold: number | null;
  worksAr: string;
  doesNotWorkAr: string;
  feeAr: string;
  statusAr: (agreement: EmbassyAgreement) => string;
  catchupDueGold: (agreement: EmbassyAgreement) => number | null;
}

export function embassyAllianceView(
  agreements: readonly EmbassyAgreement[],
  worldInflationIndex: number | null
): EmbassyAllianceView {
  const pendingCount = agreements.filter((a) => a.status === 'pending').length;
  const activeCount = agreements.filter((a) => a.status === 'active').length;
  const suspendedCount = agreements.filter((a) => a.status === 'suspended').length;
  const nonDissolvedCount = agreements.filter((a) => a.status !== 'dissolved').length;
  const currentFeeGold =
    worldInflationIndex !== null && Number.isFinite(worldInflationIndex)
      ? computeEmbassyFee(worldInflationIndex)
      : null;
  // V3.361: arrears are a debt on an ACTIVE embassy too, not only a
  // suspended one — the catch-up due is arrears + current month in
  // both states, matching the fee step below.
  const catchupDueGold = (agreement: EmbassyAgreement): number | null =>
    (agreement.status === 'suspended' ||
      (agreement.status === 'active' && agreement.feeArrearsMonths > 0)) &&
    currentFeeGold !== null
      ? currentFeeGold * (Math.max(0, Math.floor(agreement.feeArrearsMonths)) + 1)
      : null;
  return {
    pendingCount,
    activeCount,
    suspendedCount,
    nonDissolvedCount,
    currentFeeGold,
    worksAr:
      'اللي شغال فعلًا: طلب سفارة وموافقة أو رفض المضيف،\nوتخصيص قطعة أرض فارغة مناسبة عند المضيف من غير\nنقل ملكيتها؛ الملكية تفضل للمضيف.\nالسفارة النشطة بس تفتح عروض «للحلفاء فقط» في السوق\nالعالمي فقط، والمشتري الحليف يدفع 80% من السعر والبائع\nياخد نفس الـ80% وقصر الشعب ياخد صفر بدل عمولته\nالعادية 5%.',
    doesNotWorkAr:
      'اللي مش موجود: تحالف جماعي سياسي أو دفاع مشترك\nأو نقل أرض أو تصويت وقرارات جماعية أو عقوبات\nأو طرد، ومفيش خصم سفارات في البورصة ولا تسليم\nخامات مضمون من الحليف. سفارات ثنائية لوحدها مش بتثبت\nهدف «تحالف فيه أكثر من 3 لاعبين»،\nفتقدم الهدف ده مش بيتحسب منها دلوقتي.',
    feeAr: currentFeeGold !== null
      ? `الضيف يدفع الرسم الشهري ${currentFeeGold} ذهب لقصر الشعب،\nمش للمضيف. المضيف ياخد مقابل التخصيص والاستضافة مرة واحدة\nبس ويحصّله لوحده. تأخير شهرين يوقف ميزة السوق،\nو3 شهور يحلّ السفارة.`
      : 'الرسم الشهري لسه مش معروف لإن رقم غلاء العالم\nما وصلش؛ اللعبة مش هتخمنه،\nفمش هيتخصم رسم ولا يتحسب تأخير لحد ما الرقم\nيوصل. لما يتعرف، الضيف يدفعه لقصر الشعب مش للمضيف.',
    catchupDueGold,
    statusAr: (agreement) => {
      if (agreement.status === 'pending') {
        return 'طلب لسه مستني موافقة المضيف:\nمفيش ميزة سوق ومفيش مقابل أو رسم اتخصم.\nالقبول يشترط أرضًا فارغة مناسبة للتخصيص عند المضيف؛\nوالرفض يمنع إعادة الطلب لنفس المملكة لحد ما يعدي\nشهر عالمي كامل.';
      }
      if (agreement.status === 'suspended') {
        const catchup = catchupDueGold(agreement);
        return `السفارة موقوفة لمتأخرات الرسوم\nميزة السوق واقفة.${catchup !== null ? ` مفيش زر دفع فوري\nترجع نشطة في شهر الضيف\nلو ذهب خزينته غطى ${catchup} ذهب: المتأخرات والشهر الحالي.` : ' مبلغ الرجوع هيتعرف\nلما رقم الغلاء يوصل.'} \nعند 3 شهور تأخير تنحلّ.`;
      }
      if (agreement.status === 'active') {
        const base = agreement.priceSettled
          ? 'السفارة نشطة وميزة السوق شغالة، ومقابل التخصيص والاستضافة اتسدد.'
          : 'السفارة نشطة وميزة السوق شغالة.\nمقابل التخصيص والاستضافة لسه ما اتسددش؛\nيتسدد من خزينة الضيف آخر الشهر لما تكفي،\nوبعدها المضيف يحصّله.';
        if (agreement.feeArrearsMonths > 0) {
          const catchup = catchupDueGold(agreement);
          return `${base}\nعليها متأخرات رسوم ${monthsCountAr(Math.floor(agreement.feeArrearsMonths))}.\n${catchup !== null ? `المستحق في شهر الضيف ${catchup} ذهب.\nالمبلغ ده المتأخرات والشهر الحالي مع بعض.` : 'مبلغ المستحق هيتعرف\nلما رقم الغلاء يوصل.'}\nالمتأخرات مش بتتمسح بشهر واحد.`;
        }
        return base;
      }
      return 'السفارة منحلّة ومفيش ميزة سوق منها.';
    },
  };
}


/**
 * V3.340: one honest request/fee/privilege view over the same
 * agreements, plots and pending host payment the overlay reads.
 * Request: bilateral, host consent, suitable plot, 4 non-dissolved
 * slots, nothing deducted on sending. Fee: guest-only, to the
 * People's Palace, settled only inside the guest's monthly
 * processing — there is no pay-now button, so a suspended embassy
 * cannot be revived by a press today. Privilege: ACTIVE only,
 * allied-only market listings at the 80% split; pending/suspended
 * grant nothing, and no collective political alliance exists.
 * No numbers change.
 */
export interface EmbassyRequestFeePrivilegeView {
  titleAr: string;
  incomingPending: number;
  outgoingPending: number;
  activeAsHost: number;
  activeAsGuest: number;
  suspendedCount: number;
  dissolvedCount: number;
  slotsUsed: number;
  slotsFree: number;
  currentFeeGold: number | null;
  monthlyFeeAsGuestGold: number | null;
  catchupDueAsGuestGold: number | null;
  unsettledConsiderationAsGuestGold: number;
  pendingCollectGold: number;
  dissolveScheduledCount: number;
  hostedWithoutPlotCount: number;
  linesAr: string[];
}

export function embassyRequestFeePrivilegeView(input: {
  agreements: readonly EmbassyAgreement[];
  myUid: string | null;
  worldInflationIndex: number | null;
  pendingPaymentGold: number;
  embassyPlotAgreementIds: readonly string[];
}): EmbassyRequestFeePrivilegeView {
  const mine = input.myUid
    ? input.agreements.filter(
        (a) => a.hostUid === input.myUid || a.guestUid === input.myUid
      )
    : [];
  const incomingPending = mine.filter(
    (a) => a.hostUid === input.myUid && a.status === 'pending'
  ).length;
  const outgoingPending = mine.filter(
    (a) => a.guestUid === input.myUid && a.status === 'pending'
  ).length;
  const activeAsHost = mine.filter(
    (a) => a.hostUid === input.myUid && a.status === 'active'
  ).length;
  const activeAsGuest = mine.filter(
    (a) => a.guestUid === input.myUid && a.status === 'active'
  ).length;
  const suspended = mine.filter((a) => a.status === 'suspended');
  const dissolvedCount = mine.filter((a) => a.status === 'dissolved').length;
  const slotsUsed = mine.filter((a) => a.status !== 'dissolved').length;
  const slotsFree = Math.max(
    0,
    MAX_EMBASSY_AGREEMENTS_PER_KINGDOM - slotsUsed
  );
  const currentFeeGold =
    input.worldInflationIndex !== null &&
    Number.isFinite(input.worldInflationIndex)
      ? computeEmbassyFee(input.worldInflationIndex)
      : null;
  const guestLive = mine.filter(
    (a) =>
      a.guestUid === input.myUid &&
      (a.status === 'active' || a.status === 'suspended')
  );
  const monthlyFeeAsGuestGold =
    currentFeeGold === null ? null : currentFeeGold * guestLive.length;
  const catchupDueAsGuestGold =
    currentFeeGold === null
      ? null
      : guestLive
          .filter((a) => a.feeArrearsMonths > 0)
          .reduce(
            (sum, a) =>
              sum +
              currentFeeGold *
                (Math.max(0, Math.floor(a.feeArrearsMonths)) + 1),
            0
          );
  const unsettledConsiderationAsGuestGold = guestLive
    .filter((a) => !a.priceSettled)
    .reduce((sum, a) => sum + Math.max(0, Math.floor(a.priceAgreed)), 0);
  const pendingCollectGold = Math.max(
    0,
    Math.floor(
      Number.isFinite(input.pendingPaymentGold)
        ? input.pendingPaymentGold
        : 0
    )
  );
  const dissolveScheduledCount = mine.filter(
    (a) => a.status !== 'dissolved' && a.dissolveEffectiveMonth != null
  ).length;
  const plotIds = new Set(input.embassyPlotAgreementIds);
  const hostedWithoutPlotCount = mine.filter(
    (a) =>
      a.hostUid === input.myUid &&
      (a.status === 'active' || a.status === 'suspended') &&
      !plotIds.has(a.id)
  ).length;
  const linesAr = [
    `الطلب: وارد مستني موافقتك ${requestsCountAr(incomingPending)}،\nومرسل منك مستني المضيف ${requestsCountAr(outgoingPending)}،\nومقاعدك المستعملة ${seatsCountAr(slotsUsed)} من ${seatsObjectCountAr(MAX_EMBASSY_AGREEMENTS_PER_KINGDOM)} (فاضي ${seatsCountAr(slotsFree)}).\nإرسال الطلب مش بيخصم حاجة؛\nمقابل التخصيص والاستضافة المعروض بين ${EMBASSY_MIN_PRICE} ذهب و${EMBASSY_MAX_PRICE} ذهب،\nوالقبول يشترط أرضًا فارغة مناسبة عند المضيف وملكيتها تفضل\nله، والرفض يمنع إعادة الطلب لنفس المملكة لحد ما\nيعدي شهر عالمي كامل.`,
    currentFeeGold !== null
      ? `الرسم: الضيف بس يدفع ${currentFeeGold} ذهب شهريًا لقصر الشعب\nمش للمضيف (أساس ${EMBASSY_BASE_MONTHLY_FEE} بيتحرك مع غلاء العالم).\nرسم سفاراتك كضيف ${monthlyFeeAsGuestGold} ذهب في الشهر،\nوبيتخصم آخر شهرك بس — مفيش زر دفع\nفوري. تأخير شهرين يوقف الامتياز و3 شهور يحلّ السفارة،\nوالرسم المدفوع مش بيترجع.`
      : 'الرسم: لسه مش معروف لإن رقم غلاء العالم ما\nوصلش؛ مش هيتخصم رسم ولا يتحسب تأخير لحد ما\nيوصل، واللعبة مش هتخمنه. لما يتعرف،\nالضيف بس يدفعه لقصر الشعب آخر شهره،\nومفيش زر دفع فوري.',
    `المقابل والمتأخرات:\nعليك كضيف ${unsettledConsiderationAsGuestGold} ذهب لسه ما اتسددش،\nبيتسدد آخر الشهر لو الخزينة غطاه،\nوبعدها المضيف يحصّله.\nليك مستحقات استضافة جاهزة ${pendingCollectGold} ذهب.${catchupDueAsGuestGold !== null && catchupDueAsGuestGold > 0 ? `\nمتأخرات سفاراتك النشطة المتأخرة والموقوفة ${catchupDueAsGuestGold} ذهب\n(المتأخرات والشهر الحالي مع بعض)،\nبتتسدد آخر شهرك الجاي لو الخزينة غطتها كلها،\nومش بتتمسح بدفع شهر واحد.` : ''}`,
    `الامتياز: نشطة عندك كمضيف ${embassiesCountAr(activeAsHost)}،\nوكضيف ${embassiesCountAr(activeAsGuest)}،\nوموقوفة ${embassiesCountAr(suspended.length)}،\nومنحلّة ${embassiesCountAr(dissolvedCount)}.\nالنشطة بس تفتح عروض «للحلفاء فقط» في سوق اللاعبين:\nالمشتري الحليف يدفع 80% والبائع ياخد نفس الـ80% وقصر\nالشعب صفر بدل عمولته العادية 5%؛\nالمستنية والموقوفة مفيش منها امتياز،\nومفيش خصم بورصة ولا دفاع مشترك ولا تحالف جماعي\nسياسي.`,
    `الحلّ والأرض:\nطلبات حلّ مجدولة ${requestsCountAr(dissolveScheduledCount)}،\nبتسرى في شهر الضيف بعد رسم الشهر الجاري\nالغياب أو تأخر الغلاء يؤخرها.${hostedWithoutPlotCount > 0 ? ` عندك ${embassiesCountAr(hostedWithoutPlotCount)} بلا قطعة\nسبب غيابها مش مسجل\nالامتياز من حالة الاتفاقية` : ''}`,
  ];
  return {
    titleAr: 'السفارة الثنائية — طلب ورسم وامتياز',
    incomingPending,
    outgoingPending,
    activeAsHost,
    activeAsGuest,
    suspendedCount: suspended.length,
    dissolvedCount,
    slotsUsed,
    slotsFree,
    currentFeeGold,
    monthlyFeeAsGuestGold,
    catchupDueAsGuestGold,
    unsettledConsiderationAsGuestGold,
    pendingCollectGold,
    dissolveScheduledCount,
    hostedWithoutPlotCount,
    linesAr,
  };
}

/**
 * V3.340: every precondition for SENDING a proposal, named before
 * the press — the button used to stay enabled for a kingdom with a
 * pending/active pair or a rejection cooldown and only refuse after
 * the press. Mirrors proposeEmbassy's own gates; no numbers change.
 */
export function embassyProposeGate(input: {
  agreements: readonly EmbassyAgreement[];
  myUid: string | null;
  targetHostUid: string;
  priceAgreed: number;
  currentWorldMonth: number;
}): EmbassyGateCheck {
  if (!input.myUid) {
    return { ok: false, reasonAr: 'سجّل الدخول عبر «العالم المشترك» الأول عشان تقترح سفارة' };
  }
  if (!input.targetHostUid) {
    return { ok: false, reasonAr: 'مفيش مملكة مضيفة متاحة دلوقتي' };
  }
  if (input.targetHostUid === input.myUid) {
    return { ok: false, reasonAr: 'لا يمكنك اقتراح سفارة مع مملكتك نفسها' };
  }
  const slotsUsed = input.agreements.filter(
    (a) =>
      (a.hostUid === input.myUid || a.guestUid === input.myUid) &&
      a.status !== 'dissolved'
  ).length;
  if (slotsUsed >= MAX_EMBASSY_AGREEMENTS_PER_KINGDOM) {
    return {
      ok: false,
      reasonAr: `بلغت حد ${MAX_EMBASSY_AGREEMENTS_PER_KINGDOM} سفارات غير منحلّة؛ حلّ واحدة الأول`,
    };
  }
  if (
    !Number.isInteger(input.priceAgreed) ||
    input.priceAgreed < EMBASSY_MIN_PRICE ||
    input.priceAgreed > EMBASSY_MAX_PRICE
  ) {
    return {
      ok: false,
      reasonAr: `المقابل لازم يكون بين ${EMBASSY_MIN_PRICE} ذهب و${EMBASSY_MAX_PRICE} ذهب`,
    };
  }
  const pair = input.agreements.find(
    (a) => a.hostUid === input.targetHostUid && a.guestUid === input.myUid
  );
  const pairCheck = canProposeEmbassyPair(pair, input.currentWorldMonth);
  if (!pairCheck.ok) {
    return { ok: false, reasonAr: pairCheck.reasonAr ?? 'يوجد طلب سفارة سابق مع هذه المملكة يمنع اقتراحًا جديدًا الآن' };
  }
  return { ok: true };
}

/**
 * Element N1.2 & Harden N1:
 * Enforces one pending proposal per ordered pair + 1 world month rejection cooldown.
 */
export function canProposeEmbassyPair(
  existing: EmbassyAgreement | null | undefined,
  currentWorldMonth: number
): { ok: boolean; reasonAr?: string } {
  if (!existing) return { ok: true };
  if (existing.status === 'pending') {
    return { ok: false, reasonAr: 'يوجد بالفعل طلب سفارة معلّق لهذه المملكة' };
  }
  if (existing.status === 'active' || existing.status === 'suspended') {
    return { ok: false, reasonAr: 'توجد سفارة قائمة بالفعل مع هذه المملكة' };
  }
  if (
    existing.status === 'dissolved' &&
    typeof existing.rejectedMonth === 'number' &&
    currentWorldMonth <= existing.rejectedMonth
  ) {
    return {
      ok: false,
      reasonAr: 'لا يمكن إعادة اقتراح السفارة بعد الرفض قبل مرور\nشهر عالمي كامل',
    };
  }
  return { ok: true };
}

/**
 * Element N1.3 & N1.4 truth rule:
 * Keeps an embassy plot marker ONLY while an active or suspended agreement names this host+guest
 * AND the plot cube still qualifies; immediately removes it on dissolution or if cube disqualifies.
 */
export function reconcileEmbassyPlots(
  currentPlots: readonly EmbassyPlotMarker[],
  agreements: readonly EmbassyAgreement[] | null,
  myUid: string | null,
  cubes: Cube[],
  campCubeId: number | null
): EmbassyPlotMarker[] {
  if (!myUid) return [];
  // V3.360: null agreements = the fetch FAILED / is unknown, not a
  // proven empty list. A failed fetch used to return [] and this
  // reconcile then wiped every hosted plot marker (freeing the cube
  // for building/mortgage and persisting the loss on autosave) even
  // though the embassy was still active server-side. Unknown keeps
  // the markers that still qualify cube-wise; only a proven list
  // may remove or heal markers.
  if (agreements === null) {
    return sanitizeEmbassyPlotsOnHydrate(
      [...currentPlots],
      cubes,
      campCubeId
    );
  }
  const palace = findPalaceCube(cubes);
  const palaceCubeId = palace ? palace.id : null;

  const myHostedByAgreementId = new Map<string, EmbassyAgreement>();
  for (const ag of agreements) {
    if (
      ag.hostUid === myUid &&
      (ag.status === 'active' || ag.status === 'suspended')
    ) {
      myHostedByAgreementId.set(ag.id, ag);
    }
  }

  const next: EmbassyPlotMarker[] = [];
  const seenCubes = new Set<number>();

  for (const marker of currentPlots) {
    const ag = myHostedByAgreementId.get(marker.agreementId);
    if (!ag || ag.guestUid !== marker.guestUid) continue;
    const cube = cubes[marker.cubeId];
    if (!isValidEmbassyPlotCube(cube, palaceCubeId, campCubeId, seenCubes)) {
      continue;
    }
    seenCubes.add(marker.cubeId);
    next.push({
      agreementId: ag.id,
      cubeId: marker.cubeId,
      guestUid: ag.guestUid,
      guestNameAr: ag.guestNameAr ?? marker.guestNameAr,
      guestColor: ag.guestColor ?? marker.guestColor ?? PROVINCE_COLORS[1],
    });
  }

  // V3.273: heal legacy active/suspended hosted agreements that went
  // live without a recorded plot (approval used to drop the marker):
  // allocate a real suitable plot now; invent nothing when no land
  // qualifies — the overlay declares that state honestly.
  const markedIds = new Set(next.map((p) => p.agreementId));
  for (const ag of myHostedByAgreementId.values()) {
    if (markedIds.has(ag.id)) continue;
    const cube = pickEmbassyPlotCube(cubes, campCubeId, seenCubes);
    if (!cube) continue;
    seenCubes.add(cube.id);
    next.push({
      agreementId: ag.id,
      cubeId: cube.id,
      guestUid: ag.guestUid,
      guestNameAr: ag.guestNameAr,
      guestColor: ag.guestColor ?? PROVINCE_COLORS[1],
    });
  }

  return next;
}

export function sanitizeEmbassyPlotsOnHydrate(
  raw: EmbassyPlotMarker[] | undefined,
  cubes: Cube[],
  campCubeId: number | null
): EmbassyPlotMarker[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const palace = findPalaceCube(cubes);
  const palaceCubeId = palace ? palace.id : null;
  const seenCubes = new Set<number>();
  const seenAgreements = new Set<string>();
  const clean: EmbassyPlotMarker[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    if (
      typeof item.agreementId !== 'string' ||
      item.agreementId.length === 0 ||
      typeof item.guestUid !== 'string' ||
      item.guestUid.length === 0
    ) {
      continue;
    }
    if (
      typeof item.cubeId !== 'number' ||
      !Number.isInteger(item.cubeId) ||
      item.cubeId < 0 ||
      item.cubeId >= cubes.length
    ) {
      continue;
    }
    if (seenCubes.has(item.cubeId) || seenAgreements.has(item.agreementId)) {
      continue;
    }
    if (!isValidEmbassyPlotCube(cubes[item.cubeId], palaceCubeId, campCubeId, seenCubes)) {
      continue;
    }
    seenCubes.add(item.cubeId);
    seenAgreements.add(item.agreementId);
    clean.push({
      agreementId: item.agreementId,
      cubeId: item.cubeId,
      guestUid: item.guestUid,
      guestNameAr:
        typeof item.guestNameAr === 'string'
          ? sanitizeDisplayText(item.guestNameAr, 'مملكة حليفة', MAX_KINGDOM_NAME_LENGTH)
          : undefined,
      guestColor:
        typeof item.guestColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(item.guestColor)
          ? item.guestColor
          : PROVINCE_COLORS[1],
    });
  }

  return clean;
}

export interface MonthlyEmbassyFeeStep {
  feePaid: number;
  arrearsDelta: number;
  nextStatus: EmbassyStatus;
  nextArrears: number;
  dissolvedBySchedule: boolean;
}

/**
 * Element N1.4 & Harden N1:
 * Pure monthly fee & arrears state transition for a guest kingdom's embassy:
 * - Active or suspended: the amount due is arrears + current month
 *   (`fee * (arrears + 1)`); paying it in full clears arrears and
 *   keeps/returns status 'active'. V3.361: an active embassy with
 *   one missed month used to pay only the current fee and have the
 *   missed month erased, while a suspended one owed arrears +
 *   current — the same debt was forgiven in one state and charged
 *   in the other, and the palace lost the missed fee.
 * - Otherwise arrears + 1 (at 2 -> suspended, at 3 -> dissolved);
 *   no partial payment, exactly as the suspended path always was.
 * - Scheduled dissolution (`dissolveEffectiveMonth <= totalMonths`): takes effect AFTER current month's fee is settled,
 *   preventing mid-month fee dodging.
 */
export function computeMonthlyEmbassyFeeStep(
  agreement: EmbassyAgreement,
  fee: number,
  availableGold: number,
  totalMonths: number
): MonthlyEmbassyFeeStep {
  const safeFee = Math.max(0, Math.floor(fee));
  const safeGold = Math.max(0, Math.floor(availableGold));
  const currentArrears = Math.max(0, Math.floor(agreement.feeArrearsMonths));
  const isDissolveDue =
    typeof agreement.dissolveEffectiveMonth === 'number' &&
    totalMonths >= agreement.dissolveEffectiveMonth;

  let feePaid = 0;
  let arrearsDelta = 0;
  let nextArrears = currentArrears;
  let nextStatus: EmbassyStatus = agreement.status;

  if (agreement.status === 'active' || agreement.status === 'suspended') {
    const catchupDue = safeFee * (currentArrears + 1);
    if (safeGold >= catchupDue) {
      feePaid = catchupDue;
      nextArrears = 0;
      nextStatus = 'active';
    } else {
      nextArrears = currentArrears + 1;
      arrearsDelta = 1;
      if (nextArrears >= EMBASSY_DISSOLVE_ARREARS) {
        nextStatus = 'dissolved';
      } else if (nextArrears >= EMBASSY_SUSPEND_ARREARS) {
        nextStatus = 'suspended';
      } else {
        nextStatus = 'active';
      }
    }
  }

  // Dissolution scheduled mid-month takes effect at the month boundary AFTER current fee falls due
  let dissolvedBySchedule = false;
  if (isDissolveDue && nextStatus !== 'dissolved') {
    nextStatus = 'dissolved';
    dissolvedBySchedule = true;
  }

  return {
    feePaid,
    arrearsDelta,
    nextStatus,
    nextArrears,
    dissolvedBySchedule,
  };
}

export function normalizeEmbassyDoc(
  id: string,
  raw: Partial<EmbassyAgreement>
): EmbassyAgreement | null {
  if (
    !raw ||
    typeof raw.hostUid !== 'string' ||
    typeof raw.guestUid !== 'string' ||
    !raw.hostUid ||
    raw.hostUid === raw.guestUid
  ) {
    return null;
  }
  const status: EmbassyStatus =
    raw.status === 'pending' ||
    raw.status === 'active' ||
    raw.status === 'suspended' ||
    raw.status === 'dissolved'
      ? raw.status
      : 'dissolved';
  return {
    id,
    hostUid: raw.hostUid,
    guestUid: raw.guestUid,
    status,
    priceAgreed: Math.max(0, Math.floor(raw.priceAgreed ?? 0)),
    feeArrearsMonths: Math.max(0, Math.floor(raw.feeArrearsMonths ?? 0)),
    createdMonth: Math.max(0, Math.trunc(raw.createdMonth ?? 0)),
    // EMBASSY SAVE FIX (owner live defect 2026-12-06 18:08): an ABSENT
    // optional field must stay ABSENT — never materialise it as an
    // explicit `undefined` value. Every embassy write spreads this
    // normalised doc into tx.set(...), and the Firestore JS SDK
    // (getFirestore with no settings: ignoreUndefinedProperties is
    // false) rejects ANY document carrying an undefined field value
    // client-side ("Unsupported field value: undefined … lastFeeMonth")
    // BEFORE the request reaches the server or its rules. A pending
    // proposal never has lastFeeMonth (proposeEmbassy does not write
    // it), so acceptance — and reject/dissolve/settle spread-writes
    // from the same doc — failed deterministically at the save step
    // while every game-side gate passed. See tests/embassy-save-test.ts.
    ...(typeof raw.lastFeeMonth === 'number'
      ? { lastFeeMonth: Math.trunc(raw.lastFeeMonth) }
      : {}),
    priceSettled: Boolean(raw.priceSettled),
    dissolveEffectiveMonth:
      typeof raw.dissolveEffectiveMonth === 'number'
        ? Math.trunc(raw.dissolveEffectiveMonth)
        : null,
    rejectedMonth:
      typeof raw.rejectedMonth === 'number'
        ? Math.trunc(raw.rejectedMonth)
        : null,
    guestColor:
      typeof raw.guestColor === 'string' ? raw.guestColor : PROVINCE_COLORS[1],
    hostNameAr: sanitizeDisplayText(
      raw.hostNameAr,
      'المملكة المضيفة',
      MAX_KINGDOM_NAME_LENGTH
    ),
    guestNameAr: sanitizeDisplayText(
      raw.guestNameAr,
      'المملكة الضيفة',
      MAX_KINGDOM_NAME_LENGTH
    ),
    // Same law as lastFeeMonth above: omit the key when absent, never
    // emit `updatedAt: undefined` into an object that may be re-written.
    ...(typeof raw.updatedAt === 'number'
      ? { updatedAt: Math.trunc(raw.updatedAt) }
      : {}),
  };
}

/**
 * V3.360: null = UNKNOWN (offline, no services, or the read failed);
 * [] = proven no agreements. Callers must never reconcile plot
 * markers or clear the agreements list on null.
 */
export async function fetchMyEmbassyAgreements(
  uid: string
): Promise<EmbassyAgreement[] | null> {
  if (!isOnlineWorldEnabled() || !uid) return null;
  try {
    const services = await getFirebaseServices();
    if (!services) return null;
    const { collection, getDocs, limit, query, startAfter, where } =
      await import('firebase/firestore');
    const colRef = collection(services.db, 'embassyAgreements');
    // V3.441 AUD-18: cursor-page BOTH sides (100/page, default
    // document-id order, single-field equality index — no new
    // composite index needed) until a short page proves the end.
    // V3.438 returned UNKNOWN (null) past 100 per side; paging
    // removes that ceiling without ever returning a silently
    // truncated list that could clear live markers. A failed page
    // still throws into the catch below and stays UNKNOWN.
    const fetchSide = (field: 'hostUid' | 'guestUid') =>
      collectAllCursorPages(
        EMBASSY_AGREEMENTS_PAGE_SIZE,
        async (cursor: QueryDocumentSnapshot | null) => {
        const snap = await getDocs(
          query(
            colRef,
            where(field, '==', uid),
            ...(cursor ? [startAfter(cursor)] : []),
            limit(EMBASSY_AGREEMENTS_PAGE_SIZE)
          )
        );
          return {
            items: snap.docs,
            cursor: snap.docs.at(-1) ?? null,
            docCount: snap.size,
          };
        }
      );
    const [hostDocs, guestDocs] = await Promise.all([
      fetchSide('hostUid'),
      fetchSide('guestUid'),
    ]);
    const map = new Map<string, EmbassyAgreement>();
    const absorb = (docs: typeof hostDocs) => {
      for (const d of docs) {
        const norm = normalizeEmbassyDoc(
          d.id,
          d.data() as Partial<EmbassyAgreement>
        );
        if (norm) map.set(norm.id, norm);
      }
    };
    absorb(hostDocs);
    absorb(guestDocs);
    return Array.from(map.values()).sort(
      (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)
    );
  } catch {
    return null;
  }
}

export async function fetchMyEmbassyPayment(uid: string): Promise<number> {
  if (!isOnlineWorldEnabled() || !uid) return 0;
  try {
    const services = await getFirebaseServices();
    if (!services) return 0;
    const { doc, getDoc } = await import('firebase/firestore');
    const snap = await getDoc(doc(services.db, 'embassyPayments', uid));
    if (!snap.exists()) return 0;
    const data = snap.data() as Partial<EmbassyPaymentDoc>;
    return typeof data.pendingGold === 'number' && Number.isFinite(data.pendingGold)
      ? Math.max(0, Math.floor(data.pendingGold))
      : 0;
  } catch {
    return 0;
  }
}

/**
 * Element N1.2: Propose an embassy to hostUid with priceAgreed >= 100.
 * Enforces max 4 non-dissolved agreements, one pending per ordered pair, and 1-world-month rejection cooldown.
 */
export async function proposeEmbassy(params: {
  hostUid: string;
  guestUid: string;
  priceAgreed: number;
  createdMonth: number;
  hostNameAr: string;
  guestNameAr: string;
  guestColor?: string;
  currentWorldMonth?: number;
}): Promise<{ ok: boolean; agreement?: EmbassyAgreement; errorAr?: string }> {
  if (!isOnlineWorldEnabled() || !params.guestUid || !params.hostUid) {
    return { ok: false, errorAr: 'سجّل الدخول أولًا لاقتراح سفارة' };
  }
  if (params.hostUid === params.guestUid) {
    return { ok: false, errorAr: 'لا يمكنك اقتراح سفارة مع مملكتك نفسها' };
  }
  const priceAgreed = Math.floor(params.priceAgreed);
  if (
    !Number.isInteger(priceAgreed) ||
    priceAgreed < EMBASSY_MIN_PRICE ||
    priceAgreed > EMBASSY_MAX_PRICE
  ) {
    return {
      ok: false,
      errorAr: `مقابل السفارة لازم يكون بين ${EMBASSY_MIN_PRICE} ذهب و${EMBASSY_MAX_PRICE} ذهب`,
    };
  }

  try {
    const services = await getFirebaseServices();
    if (!services) return { ok: false, errorAr: 'تعذر الاتصال بالسفارات' };
    const { doc, runTransaction } = await import('firebase/firestore');

    const myExisting = await fetchMyEmbassyAgreements(params.guestUid);
    if (myExisting === null) {
      return {
        ok: false,
        errorAr: 'تعذر التحقق من سفاراتك الحالية — تحقق من الاتصال وأعد المحاولة',
      };
    }
    const myActiveIds = myExisting
      .filter((a) => a.status !== 'dissolved')
      .map((a) => a.id);

    const agId = makeEmbassyAgreementId(params.hostUid, params.guestUid);
    const agRef = doc(services.db, 'embassyAgreements', agId);
    const worldMonth = params.currentWorldMonth ?? getWorldEpochMonth();

    const agreement = await runTransaction(services.db, async (tx) => {
      // Verify guest has < 4 non-dissolved agreements inside transaction
      let liveNonDissolved = 0;
      for (const existingId of myActiveIds) {
        const s = await tx.get(doc(services.db, 'embassyAgreements', existingId));
        if (s.exists()) {
          const d = s.data() as Partial<EmbassyAgreement>;
          if (d.status && d.status !== 'dissolved') {
            liveNonDissolved += 1;
          }
        }
      }
      if (liveNonDissolved >= MAX_EMBASSY_AGREEMENTS_PER_KINGDOM) {
        throw embassyRefusalError(
          `الحد الأقصى ${MAX_EMBASSY_AGREEMENTS_PER_KINGDOM} سفارات نشطة أو معلّقة لكل مملكة`
        );
      }

      const pairSnap = await tx.get(agRef);
      const existingPair = pairSnap.exists()
        ? normalizeEmbassyDoc(
            pairSnap.id,
            pairSnap.data() as Partial<EmbassyAgreement>
          )
        : null;
      const check = canProposeEmbassyPair(existingPair, worldMonth);
      if (!check.ok) {
        throw embassyRefusalError(
          check.reasonAr ?? 'يوجد طلب سفارة سابق مع هذه المملكة يمنع اقتراحًا جديدًا الآن'
        );
      }

      const nowMs = Math.trunc(Date.now());
      const nextDoc: EmbassyAgreement = {
        id: agId,
        hostUid: params.hostUid,
        guestUid: params.guestUid,
        status: 'pending',
        priceAgreed,
        feeArrearsMonths: 0,
        createdMonth: Math.max(0, Math.trunc(params.createdMonth)),
        priceSettled: false,
        dissolveEffectiveMonth: null,
        rejectedMonth: null,
        guestColor: params.guestColor ?? PROVINCE_COLORS[1],
        hostNameAr: sanitizeDisplayText(
          params.hostNameAr,
          'المملكة المضيفة',
          MAX_KINGDOM_NAME_LENGTH
        ),
        guestNameAr: sanitizeDisplayText(
          params.guestNameAr,
          'المملكة الضيفة',
          MAX_KINGDOM_NAME_LENGTH
        ),
        updatedAt: nowMs,
      };
      tx.set(agRef, nextDoc);
      return nextDoc;
    });

    return { ok: true, agreement };
  } catch (err) {
    // A named gate reason (slots / pair state / cooldown) is threaded
    // out verbatim — it used to be swallowed by the generic below.
    const reasonAr = embassyRefusalReasonAr(err);
    if (reasonAr) return { ok: false, errorAr: reasonAr };
    // Tier 5 (B2): never surface the raw SDK/error text to the player;
    // name the failing stage instead (the world-database save).
    return {
      ok: false,
      errorAr: 'تعذر إرسال اقتراح السفارة —\nتحقق من الاتصال وحاول تاني',
    };
  }
}

/**
 * Element N1.2: Host approves a pending embassy proposal in ONE transaction.
 * V3.273: approval is gated on a suitable free plot BEFORE activation —
 * no land, no activation, proposal stays pending with the reason named.
 * The returned plotMarker must be installed by the caller (App).
 */
export async function approveEmbassyProposal(params: {
  hostUid: string;
  agreementId: string;
  cubes: Cube[];
  campCubeId: number | null;
  existingPlots: readonly EmbassyPlotMarker[];
}): Promise<{
  ok: boolean;
  agreement?: EmbassyAgreement;
  plotMarker?: EmbassyPlotMarker | null;
  errorAr?: string;
}> {
  if (!isOnlineWorldEnabled()) {
    return {
      ok: false,
      errorAr: 'سجّل الدخول أولًا من «العالم المشترك»\nلقبول السفارة',
    };
  }
  if (!params.hostUid || !params.agreementId) {
    return {
      ok: false,
      errorAr: 'معلومات قبول السفارة ناقصة —\nأعد فتح لوحة السفارات وحاول تاني',
    };
  }
  // V3.273 gate: allocation needs real land before anything activates.
  const plotGate = embassyApprovalPlotGate(
    params.cubes,
    params.campCubeId,
    params.existingPlots
  );
  if (!plotGate.ok) return { ok: false, errorAr: plotGate.reasonAr };
  try {
    const services = await getFirebaseServices();
    if (!services) return { ok: false, errorAr: 'تعذر الاتصال بالسفارات' };
    const { doc, runTransaction } = await import('firebase/firestore');

    const myExisting = await fetchMyEmbassyAgreements(params.hostUid);
    if (myExisting === null) {
      return {
        ok: false,
        errorAr: 'تعذر التحقق من سفاراتك الحالية — تحقق من الاتصال وأعد المحاولة',
      };
    }
    const myNonDissolvedIds = myExisting
      .filter((a) => a.status !== 'dissolved' && a.id !== params.agreementId)
      .map((a) => a.id);

    const agRef = doc(services.db, 'embassyAgreements', params.agreementId);

    const agreement = await runTransaction(services.db, async (tx) => {
      let otherCount = 0;
      for (const id of myNonDissolvedIds) {
        const s = await tx.get(doc(services.db, 'embassyAgreements', id));
        if (s.exists()) {
          const d = s.data() as Partial<EmbassyAgreement>;
          if (d.status && d.status !== 'dissolved') otherCount += 1;
        }
      }

      const snap = await tx.get(agRef);
      const live = snap.exists()
        ? normalizeEmbassyDoc(
            snap.id,
            snap.data() as Partial<EmbassyAgreement>
          )
        : null;
      // EVERY precondition names its real reason (owner law 2026-12-05).
      const gate = checkEmbassyAcceptance(live, params.hostUid, otherCount);
      if (!gate.ok) throw embassyRefusalError(gate.reasonAr);
      if (!live) throw embassyRefusalError('طلب السفارة هذا لم يعد موجودًا');

      const updated: EmbassyAgreement = {
        ...live,
        status: 'active',
        feeArrearsMonths: 0,
        priceSettled: false,
        dissolveEffectiveMonth: null,
        rejectedMonth: null,
        updatedAt: Math.trunc(Date.now()),
      };
      tx.set(agRef, updated);
      return updated;
    });

    const plotMarker: EmbassyPlotMarker = {
      agreementId: agreement.id,
      cubeId: plotGate.cube.id,
      guestUid: agreement.guestUid,
      guestNameAr: agreement.guestNameAr,
      guestColor: agreement.guestColor ?? PROVINCE_COLORS[1],
    };

    return { ok: true, agreement, plotMarker };
  } catch (err) {
    const reasonAr = embassyRefusalReasonAr(err);
    if (reasonAr) return { ok: false, errorAr: reasonAr };
    // Not a gate refusal: the save itself failed — name that stage.
    return {
      ok: false,
      errorAr: 'تعذر قبول اقتراح السفارة —\nتحقق من الاتصال وحاول تاني',
    };
  }
}

/**
 * Element N1.2: Host rejects a pending embassy proposal (final for that proposal; 1 world month cooldown).
 */
export async function rejectEmbassyProposal(
  hostUid: string,
  agreementId: string,
  currentWorldMonth = getWorldEpochMonth()
): Promise<{ ok: boolean; errorAr?: string }> {
  if (!isOnlineWorldEnabled()) {
    return {
      ok: false,
      errorAr: 'سجّل الدخول أولًا من «العالم المشترك»\nلرفض السفارة',
    };
  }
  if (!hostUid || !agreementId) {
    return {
      ok: false,
      errorAr: 'معلومات رفض السفارة ناقصة —\nأعد فتح لوحة السفارات وحاول تاني',
    };
  }
  try {
    const services = await getFirebaseServices();
    if (!services) return { ok: false, errorAr: 'تعذر الاتصال بالسفارات' };
    const { doc, runTransaction } = await import('firebase/firestore');
    const agRef = doc(services.db, 'embassyAgreements', agreementId);

    await runTransaction(services.db, async (tx) => {
      const snap = await tx.get(agRef);
      const live = snap.exists()
        ? normalizeEmbassyDoc(
            snap.id,
            snap.data() as Partial<EmbassyAgreement>
          )
        : null;
      const gate = checkEmbassyRejection(live, hostUid);
      if (!gate.ok) throw embassyRefusalError(gate.reasonAr);
      if (!live) throw embassyRefusalError('طلب السفارة هذا لم يعد موجودًا');
      tx.set(agRef, {
        ...live,
        status: 'dissolved',
        rejectedMonth: currentWorldMonth,
        updatedAt: Math.trunc(Date.now()),
      } satisfies EmbassyAgreement);
    });
    return { ok: true };
  } catch (err) {
    const reasonAr = embassyRefusalReasonAr(err);
    if (reasonAr) return { ok: false, errorAr: reasonAr };
    return {
      ok: false,
      errorAr: 'تعذر رفض الطلب —\nتحقق من الاتصال وحاول تاني',
    };
  }
}

/**
 * Element N1.4 & Harden N1 (fee-dodging defense):
 * Either king may request dissolution from the overlay.
 * Dissolution takes effect at the NEXT month boundary (`dissolveEffectiveMonth = currentTotalMonths + 1`)
 * so the current month's fee STILL falls due. Already paid fees are never refunded.
 */
export async function requestDissolveEmbassy(params: {
  actorUid: string;
  agreementId: string;
  currentTotalMonths: number;
}): Promise<{ ok: boolean; agreement?: EmbassyAgreement; errorAr?: string }> {
  if (!isOnlineWorldEnabled()) {
    return {
      ok: false,
      errorAr: 'سجّل الدخول أولًا من «العالم المشترك»\nلحلّ السفارة',
    };
  }
  if (!params.actorUid || !params.agreementId) {
    return {
      ok: false,
      errorAr: 'معلومات حلّ السفارة ناقصة —\nأعد فتح لوحة السفارات وحاول تاني',
    };
  }
  try {
    const services = await getFirebaseServices();
    if (!services) return { ok: false, errorAr: 'تعذر الاتصال بالسفارات' };
    const { doc, runTransaction } = await import('firebase/firestore');
    const agRef = doc(services.db, 'embassyAgreements', params.agreementId);

    const updated = await runTransaction(services.db, async (tx) => {
      const snap = await tx.get(agRef);
      if (!snap.exists()) {
        throw embassyRefusalError('هذه السفارة لم تعد موجودة — حدّث اللوحة');
      }
      const live = normalizeEmbassyDoc(
        snap.id,
        snap.data() as Partial<EmbassyAgreement>
      );
      if (!live) {
        throw embassyRefusalError('بيانات هذه السفارة تالفة — لا يمكن حلّها');
      }
      if (live.hostUid !== params.actorUid && live.guestUid !== params.actorUid) {
        throw embassyRefusalError('لست طرفًا في هذه السفارة — لا يمكنك طلب حلّها');
      }
      if (live.status === 'dissolved') return live;

      const effectiveMonth = Math.max(0, Math.trunc(params.currentTotalMonths)) + 1;
      const next: EmbassyAgreement = {
        ...live,
        dissolveEffectiveMonth:
          live.dissolveEffectiveMonth != null
            ? Math.min(live.dissolveEffectiveMonth, effectiveMonth)
            : effectiveMonth,
        updatedAt: Math.trunc(Date.now()),
      };
      tx.set(agRef, next);
      return next;
    });

    return { ok: true, agreement: updated };
  } catch (err) {
    const reasonAr = embassyRefusalReasonAr(err);
    if (reasonAr) return { ok: false, errorAr: reasonAr };
    return {
      ok: false,
      errorAr: 'تعذر تسجيل طلب حلّ السفارة —\nتحقق من الاتصال وحاول تاني',
    };
  }
}

/**
 * Element N1.4:
 * Guest-side monthly embassy fee processing (runs online-only AFTER advisor briefing).
 * Uses held worldInflationIndex — if null/unavailable, skips this month and NEVER guesses.
 * Pays fee to worldPalace/current inside a Firestore transaction.
 */
export async function processEmbassyMonthlyFees(params: {
  guestUid: string;
  totalMonths: number;
  worldInflationIndex: number | null;
  availableGold: number;
  agreements: readonly EmbassyAgreement[];
}): Promise<{
  totalFeesPaid: number;
  arrearsAdded: number;
  updatedAgreements: EmbassyAgreement[];
}> {
  if (
    !isOnlineWorldEnabled() ||
    !params.guestUid ||
    params.worldInflationIndex === null ||
    !Number.isFinite(params.worldInflationIndex)
  ) {
    return { totalFeesPaid: 0, arrearsAdded: 0, updatedAgreements: [] };
  }

  const fee = computeEmbassyFee(params.worldInflationIndex);
  const dueAgreements = params.agreements.filter(
    (ag) =>
      ag.guestUid === params.guestUid &&
      (ag.status === 'active' || ag.status === 'suspended') &&
      (ag.lastFeeMonth ?? -1) < params.totalMonths
  );
  if (dueAgreements.length === 0) {
    return { totalFeesPaid: 0, arrearsAdded: 0, updatedAgreements: [] };
  }

  try {
    const services = await getFirebaseServices();
    if (!services) {
      return { totalFeesPaid: 0, arrearsAdded: 0, updatedAgreements: [] };
    }
    const { doc, runTransaction } = await import('firebase/firestore');
    const palaceRef = doc(services.db, 'worldPalace', 'current');

    let remainingGold = Math.max(0, Math.floor(params.availableGold));
    let totalFeesPaid = 0;
    let arrearsAdded = 0;
    const updatedAgreements: EmbassyAgreement[] = [];

    for (const candidate of dueAgreements) {
      const agRef = doc(services.db, 'embassyAgreements', candidate.id);
      try {
        const res = await runTransaction(services.db, async (tx) => {
          const [agSnap, palaceSnap] = await Promise.all([
            tx.get(agRef),
            tx.get(palaceRef),
          ]);
          if (!agSnap.exists()) return null;
          const live = normalizeEmbassyDoc(
            agSnap.id,
            agSnap.data() as Partial<EmbassyAgreement>
          );
          if (
            !live ||
            live.guestUid !== params.guestUid ||
            (live.status !== 'active' && live.status !== 'suspended') ||
            (live.lastFeeMonth ?? -1) >= params.totalMonths
          ) {
            return null;
          }

          const step = computeMonthlyEmbassyFeeStep(
            live,
            fee,
            remainingGold,
            params.totalMonths
          );
          const nextDoc: EmbassyAgreement = {
            ...live,
            status: step.nextStatus,
            feeArrearsMonths: step.nextArrears,
            lastFeeMonth: params.totalMonths,
            updatedAt: Math.trunc(Date.now()),
          };
          tx.set(agRef, nextDoc);

          if (step.feePaid > 0) {
            // v2 silver shape, bound to this agreement's fee-month
            // step: rules refuse a bare palace increment and refuse
            // a fee whose agreement did not step with it.
            const palaceData = palaceSnap.exists()
              ? (palaceSnap.data() as Record<string, unknown>)
              : null;
            const prevSilver = palaceData ? palaceSilver(palaceData) : 0;
            if (prevSilver === null) throw new Error('CORRUPT_PALACE');
            tx.set(palaceRef, {
              ...encodePalaceMoney(prevSilver + step.feePaid * 100),
              ...(typeof palaceData?.lastReceiptId === 'string'
                ? { lastReceiptId: palaceData.lastReceiptId }
                : {}),
              lastFeeAgreementId: candidate.id,
              lastFeeMonth: params.totalMonths,
            });
          }

          return { step, nextDoc };
        });

        if (res) {
          remainingGold = Math.max(0, remainingGold - res.step.feePaid);
          totalFeesPaid += res.step.feePaid;
          arrearsAdded += res.step.arrearsDelta;
          updatedAgreements.push(res.nextDoc);
        }
      } catch {
        // Non-fatal: skip contended doc safely
      }
    }

    return { totalFeesPaid, arrearsAdded, updatedAgreements };
  } catch {
    return { totalFeesPaid: 0, arrearsAdded: 0, updatedAgreements: [] };
  }
}

/**
 * Element N1.2 & Harden N1:
 * Settles unpaid embassy land-price markers (`priceSettled === false`) at the guest's month processing.
 * Moves exact `priceAgreed` once into `embassyPayments/{hostUid}` inside ONE transaction.
 */
export async function settleEmbassyPricesDue(params: {
  guestUid: string;
  agreements: readonly EmbassyAgreement[];
  availableGold: number;
}): Promise<{
  totalSettledGold: number;
  settledAgreements: EmbassyAgreement[];
}> {
  if (!isOnlineWorldEnabled() || !params.guestUid) {
    return { totalSettledGold: 0, settledAgreements: [] };
  }

  const unpaid = params.agreements.filter(
    (ag) =>
      ag.guestUid === params.guestUid &&
      (ag.status === 'active' || ag.status === 'suspended') &&
      !ag.priceSettled &&
      ag.priceAgreed > 0
  );
  if (unpaid.length === 0) {
    return { totalSettledGold: 0, settledAgreements: [] };
  }

  try {
    const services = await getFirebaseServices();
    if (!services) return { totalSettledGold: 0, settledAgreements: [] };
    const { doc, runTransaction } = await import('firebase/firestore');

    let remainingGold = Math.max(0, Math.floor(params.availableGold));
    let totalSettledGold = 0;
    const settledAgreements: EmbassyAgreement[] = [];

    for (const candidate of unpaid) {
      if (remainingGold < candidate.priceAgreed) continue;
      const agRef = doc(services.db, 'embassyAgreements', candidate.id);
      const payRef = doc(services.db, 'embassyPayments', candidate.hostUid);
      try {
        const res = await runTransaction(services.db, async (tx) => {
          const [agSnap, paySnap] = await Promise.all([
            tx.get(agRef),
            tx.get(payRef),
          ]);
          if (!agSnap.exists()) return null;
          const live = normalizeEmbassyDoc(
            agSnap.id,
            agSnap.data() as Partial<EmbassyAgreement>
          );
          if (
            !live ||
            live.guestUid !== params.guestUid ||
            live.priceSettled ||
            live.priceAgreed <= 0 ||
            live.priceAgreed > remainingGold ||
            (live.status !== 'active' && live.status !== 'suspended')
          ) {
            return null;
          }

          const nowMs = Math.trunc(Date.now());
          const prevPay = paySnap.exists()
            ? Math.max(
                0,
                Math.floor(
                  ((paySnap.data() as Partial<EmbassyPaymentDoc>).pendingGold ?? 0)
                )
              )
            : 0;
          const nextDoc: EmbassyAgreement = {
            ...live,
            priceSettled: true,
            updatedAt: nowMs,
          };
          tx.set(agRef, nextDoc);
          tx.set(payRef, {
            uid: live.hostUid,
            pendingGold: prevPay + live.priceAgreed,
            updatedAt: nowMs,
            // Binds this rise to the agreement whose priceSettled
            // flips in the same transaction (rules cross-check both).
            lastAgreementId: candidate.id,
          } satisfies EmbassyPaymentDoc);
          return { amount: live.priceAgreed, nextDoc };
        });

        if (res) {
          remainingGold = Math.max(0, remainingGold - res.amount);
          totalSettledGold += res.amount;
          settledAgreements.push(res.nextDoc);
        }
      } catch {
        // Non-fatal
      }
    }

    return { totalSettledGold, settledAgreements };
  } catch {
    return { totalSettledGold: 0, settledAgreements: [] };
  }
}

/**
 * Element N1.2: Host collects pending embassy land-price payments in ONE transaction.
 */
export async function collectEmbassyPayments(hostUid: string): Promise<{
  ok: boolean;
  collectedGold: number;
  claimUpdatedAt: number;
  errorAr?: string;
}> {
  if (!isOnlineWorldEnabled() || !hostUid) {
    return { ok: false, collectedGold: 0, claimUpdatedAt: 0 };
  }
  try {
    const services = await getFirebaseServices();
    if (!services) {
      return {
        ok: false,
        collectedGold: 0,
        claimUpdatedAt: 0,
        errorAr: 'تعذر الاتصال بالسفارات',
      };
    }
    const { doc, runTransaction } = await import('firebase/firestore');
    const payRef = doc(services.db, 'embassyPayments', hostUid);

    const out = await runTransaction(services.db, async (tx) => {
      const snap = await tx.get(payRef);
      if (!snap.exists()) return { collectedGold: 0, claimUpdatedAt: 0 };
      const data = snap.data() as Partial<EmbassyPaymentDoc>;
      const pendingGold =
        typeof data.pendingGold === 'number' && Number.isFinite(data.pendingGold)
          ? Math.max(0, Math.floor(data.pendingGold))
          : 0;
      if (pendingGold <= 0) return { collectedGold: 0, claimUpdatedAt: 0 };
      const nowMs = Math.trunc(Date.now());
      tx.set(payRef, {
        uid: hostUid,
        pendingGold: 0,
        updatedAt: nowMs,
        ...(typeof data.lastAgreementId === 'string'
          ? { lastAgreementId: data.lastAgreementId }
          : {}),
      } satisfies EmbassyPaymentDoc);
      return { collectedGold: pendingGold, claimUpdatedAt: nowMs };
    });

    return { ok: true, ...out };
  } catch {
    return {
      ok: false,
      collectedGold: 0,
      claimUpdatedAt: 0,
      errorAr: 'تعذر تحصيل عائد السفارات',
    };
  }
}
