// V3.328 — one honest absence view: time / shield / settlement.
// Every line is derived from the same AwayReportData the return
// report renders (the settled window the engine actually ran) —
// never a second description that can drift. It declares the
// limits plainly: settlement is a local chronological simulation
// at return, not a live server running while the game is closed;
// time beyond the declared 90-kingdom-day cap is not settled at
// all; the shield caps satisfaction shrink and freezes monthly
// family exits, but never prevents deaths, disease or hunger
// (disease/hunger named on the face from V3.917). V3.358: the money
// line names treasury gold AND silver movement, boundary payroll
// alone (never the daily wages a second time), and the net
// arrears change in exact silver.
import { ABSENCE_MAX_SECONDS } from './absenceClock';
import { formatGoldAmountAr, formatSilverAr } from './silver';
import { formatDurationArabic, formatDurationObjectArabic } from './strings';
import {
  citizensCountAr, countedNounAr, countedVerbAr, pointsObjectCountAr,
  timesObjectCountAr,
  DAY_COUNT_FORMS_AR, POINT_COUNT_FORMS_AR,
  SOUL_COUNT_FORMS_AR, UNIT_COUNT_FORMS_AR,
} from './countNounAr';
import type { AwayReportData } from './types';

export interface AbsenceTimeShieldSettlementView {
  titleAr: string;
  trusted: boolean;
  settledSeconds: number;
  rawSeconds: number;
  capped: boolean;
  excessSeconds: number;
  dailySettlements: number;
  monthlySettlements: number;
  shieldedDefections: number;
  shieldFloor: number;
  shieldUntilDay: number;
  /** Header duration: a zero window never reads as one minute. */
  headerSubtitleAr: string;
  /** Settled kingdom days from the settled seconds themselves,
   *  never the count of midnights the window happened to cross. */
  kingdomDaysAr: string;
  linesAr: string[];
}

/** V3.1107 owner ruling: the away window is a summary of what
 *  happened in his kingdom, not a lesson in how the game works.
 *  Real settled numbers only, each line under 12 words, no time /
 *  settlement / shield mechanics on the player's face. */
export function awaySummaryView(report: AwayReportData): {
  subtitleAr: string;
  linesAr: string[];
} {
  const settledSeconds = Math.max(0, Math.floor(report.elapsedSeconds));
  const subtitleAr =
    settledSeconds > 0
      ? `غبت ${formatDurationObjectArabic(settledSeconds)}`
      : 'مفيش غياب محسوب المرة دي';
  const linesAr: string[] = [];
  const absence = report.absence;
  if (absence) {
    // V3.1642: summary treasury lines name their currency like
    // the detail money line; silver keeps its exact half.
    if (absence.goldDelta !== 0)
      linesAr.push(
        `ذهب الخزينة ${absence.goldDelta > 0 ? 'زاد' : 'نقص'} ${Math.abs(absence.goldDelta)} ذهب`
      );
    if (typeof absence.silverDelta === 'number' && absence.silverDelta !== 0)
      linesAr.push(
        `فضة الخزينة ${absence.silverDelta > 0 ? 'زادت' : 'نقصت'} ${formatSilverAr(Math.abs(absence.silverDelta))}`
      );
    if (
      typeof absence.arrearsDeltaSilver === 'number' &&
      absence.arrearsDeltaSilver > 0
    )
      linesAr.push(
        `رواتب متجمعة لسه ما اتدفعتش زادت ${formatSilverAr(absence.arrearsDeltaSilver)}`
      );
    if (absence.reputationDelta !== 0)
      linesAr.push(
        // V3.1928: amount after «زادت/نقصت» takes the oblique
        // dual («زادت 2 نقطتين», not «نقطتان»).
        `سمعة المملكة ${absence.reputationDelta > 0 ? 'زادت' : 'نقصت'} ${pointsObjectCountAr(Math.abs(absence.reputationDelta))}`
      );
    if (absence.shieldedDefections > 0)
      // V3.2056: verb phrase agrees with the count («1 مواطن كان
      // هيمشي وفضل», dual at two, plural 3-10, singular at 11).
      linesAr.push(
        `${citizensCountAr(absence.shieldedDefections)} ${countedVerbAr(absence.shieldedDefections, 'كان هيمشي وفضل', 'كانا هيمشيان وفضلا', 'كانوا هيمشوا وفضلوا')}`
      );
    // V3.1274 owner decision: kingdom stays alive while locked,
    // so the summary must name both sides — wages paid and
    // production — or a gold drop reads as silent punishment.
    // Daily + month-boundary wages in ONE line, never double.
    const wagesSilver =
      Math.max(0, absence.dailyWagePaidSilver) +
      Math.max(0, Math.round(report.payrollPaid * 100));
    if (wagesSilver > 0)
      linesAr.push(`رواتب اتدفعت وانت غايب: ${formatSilverAr(wagesSilver)}`);
  }
  const producedUnits = Object.values(report.resourcesProduced).reduce(
    (sum, n) => sum + Math.max(0, n ?? 0), 0);
  if (producedUnits > 0)
    linesAr.push(`إنتاج مملكتك وانت غايب: ${producedUnits} ${countedNounAr(producedUnits, UNIT_COUNT_FORMS_AR)}`);
  if (report.wasCapped === true)
    linesAr.push('اتحسبت أول مدة بس من غيابك الطويل');
  if (linesAr.length === 0)
    linesAr.push('مفيش تغيير يذكر في مملكتك');
  return { subtitleAr, linesAr };
}

export function absenceTimeShieldSettlementView(
  report: AwayReportData
): AbsenceTimeShieldSettlementView {
  const absence = report.absence;
  const settledSeconds = Math.max(0, Math.floor(report.elapsedSeconds));
  const rawSeconds = absence
    ? Math.max(settledSeconds, Math.floor(absence.rawElapsedSeconds))
    : settledSeconds;
  const capped = report.wasCapped === true && rawSeconds > settledSeconds;
  const excessSeconds = capped ? rawSeconds - settledSeconds : 0;
  const capDays = Math.floor(ABSENCE_MAX_SECONDS / 3600);

  const headerSubtitleAr =
    settledSeconds > 0
      ? `اتسوّت مملكتك عند عودتك عن ${formatDurationArabic(settledSeconds)}.`
      : 'لم تُحتسب مدة غياب في التقرير ده.';
  const fullKingdomDays = Math.floor(settledSeconds / 3600);
  const remainderSeconds = settledSeconds % 3600;
  const kingdomDaysAr =
    settledSeconds <= 0
      ? 'مفيش تسوية غياب في التقرير ده'
      : fullKingdomDays <= 0
        ? 'تسوية أقل من يوم مملكة كامل (الساعة الحقيقية بيوم مملكة)'
        : `تسوية ${fullKingdomDays} ${countedNounAr(fullKingdomDays, DAY_COUNT_FORMS_AR)} مملكة ${fullKingdomDays === 1 ? 'كامل' : 'كاملة'}${
            remainderSeconds > 0
              ? ` و${formatDurationArabic(remainderSeconds)} من اليوم اللي بعده`
              : ''
          } (الساعة الحقيقية بيوم مملكة)`;

  const timeLine = absence
    ? `الزمن: ${absence.declarationAr}\nغيبتك بتتحسب عند عودتك بترتيب الأيام\nوالشهور، مش شغالة وانت قافل اللعبة،\nوساعة الجهاز لوحدها ما تمنحش أي مدة.`
    : 'الزمن: مصدر وقت الغيبة دي غير معروف في التقرير\nده، فمش هنسميها مؤكدة من عندنا.';
  const capLine =
    settledSeconds <= 0
      ? 'المدة المحسوبة: صفر، فمفيش إنتاج ولا أجور ولا تسويات\nاتمنحت عن المدة دي.'
      : capped
        ? `المدة: الغيبة المؤكدة ${formatDurationArabic(rawSeconds)} ،\nواتسوّى منها ${capDays} ${countedNounAr(capDays, DAY_COUNT_FORMS_AR)} مملكة كحد أقصى معلن.\nالزيادة ${formatDurationArabic(excessSeconds)} ما اتسوّتش خالص:\nلا إنتاج ولا أجور ولا أحداث عنها،\nومش محفوظة لتسوية جاية.`
        : `المدة المحسوبة: ${formatDurationArabic(settledSeconds)} كلها اتسوّت،\nوحد الغياب المعلن ${capDays} ${countedNounAr(capDays, DAY_COUNT_FORMS_AR)} مملكة ما اتجاوزش في\nالغيبة دي.`;
  const settlementLine = absence
    ? `التسوية: إنتاج محسوب ${formatDurationArabic(absence.productionSeconds)} ،\nوتسويات يومية ${timesObjectCountAr(absence.dailySettlements)} وشهرية ${timesObjectCountAr(absence.monthlySettlements)} بترتيبها الزمني،\nمش رقم ثابت مضروب في الأيام.\nالإنتاج ما وقفش بعد 12 ساعة،\nوأفعال الملك وصفقات العالم الخارجي ما اتنفذتش أثناء الغياب.`
    : 'التسوية: أعداد التسويات اليومية والشهرية غير معروفة في التقرير ده.';
  const moneyLine = absence
    ? `الفلوس: ذهب الخزينة ${absence.goldDelta >= 0 ? '+' : ''}${absence.goldDelta} ذهب${
        typeof absence.silverDelta === 'number'
          ? `\nوفضة الخزينة ${absence.silverDelta >= 0 ? '+' : '-'}${formatSilverAr(Math.abs(absence.silverDelta))}`
          : '\nحركة فضة الخزينة مش في التقرير القديم ده'
      }.\n${
        absence.dailyWagePaidSilver > 0
          ? `أجور يومية مدفوعة ${formatSilverAr(absence.dailyWagePaidSilver)}.`
          : 'مفيش أجور يومية مدفوعة في التقرير ده.'
      }${report.payrollPaid > 0 ? `\nدفعات حدود الشهور ${formatGoldAmountAr(report.payrollPaid)}، بلا إعادة أجور يومية.` : ''}${
        typeof absence.arrearsDeltaSilver === 'number'
          ? absence.arrearsDeltaSilver > 0
            ? `\nصافي متأخرات الرواتب المجمعة زاد ${formatSilverAr(absence.arrearsDeltaSilver)}.`
            : absence.arrearsDeltaSilver < 0
              ? `\nصافي متأخرات الرواتب المجمعة نقص ${formatSilverAr(-absence.arrearsDeltaSilver)} (اتسدد من القديم).`
              : '\nصافي متأخرات الرواتب المجمعة ما اتغيرش.'
          : report.arrearsAdded > 0
            ? `\nمتأخرات رواتب مجمعة زادت ${formatGoldAmountAr(report.arrearsAdded)}.`
            : ''
      }${
        typeof absence.privateWagePaidSilver === 'number'
          ? absence.privateWagePaidSilver > 0
            ? `\nأجور مشاريع خاصة مدفوعة ${formatSilverAr(absence.privateWagePaidSilver)} (أصحابها لا الخزينة).`
            : '\nمفيش أجور مشاريع خاصة مدفوعة في الغيبة دي.'
          : '\nأجور المشاريع الخاصة مش في التقرير القديم ده.'
      }${
        typeof absence.privateArrearsDeltaSilver === 'number'
          ? absence.privateArrearsDeltaSilver > 0
            ? `\nمتأخرات أصحاب المشاريع الخاصة المجمعة زادت ${formatSilverAr(absence.privateArrearsDeltaSilver)}.`
            : absence.privateArrearsDeltaSilver < 0
              ? `\nمتأخرات أصحاب المشاريع الخاصة المجمعة نقصت ${formatSilverAr(-absence.privateArrearsDeltaSilver)} (اتسدد من القديم).`
              : ''
          : ''
      }${absence.chainTradeQty > 0 ? `\nصفقات سلاسل ${absence.chainTradeQty} ${countedNounAr(absence.chainTradeQty, UNIT_COUNT_FORMS_AR)}.` : ''}\nالسمعة ${absence.reputationDelta >= 0 ? '+' : ''}${absence.reputationDelta} ${countedNounAr(absence.reputationDelta, POINT_COUNT_FORMS_AR)}.`
    : 'الفلوس: حركة ذهب الخزينة والأجور غير معروفة في التقرير ده.';
  const shieldLine = absence
    ? `درع انشقاق الغياب: انكماش الرضا والانشقاق ما ينزّلش السكان\nأكتر من 10% من عددهم أول الغيبة (وبحد أدنى\nشخص واحد)، وخروج الأسر الشهري الجاهز مجمّد طول الغيبة.\nالدرع منع مغادرة ${citizensCountAr(absence.shieldedDefections)}،\nلكنه ما بيمنعش الوفيات ولا المرض ولا الجوع، ولا بيوقف النمو.`
    : 'درع انشقاق الغياب: أثره غير معروف في التقرير ده.';
  const returnShieldLine =
    absence && absence.shieldUntilDay > 0
      ? `درع العودة: انكماش الرضا اليومي ما ينزّلش السكان تحت\n${absence.shieldFloor} ${countedNounAr(absence.shieldFloor, SOUL_COUNT_FORMS_AR)} لحد يوم المملكة ${absence.shieldUntilDay} ،\nعشان تلحق تصلح الأسباب. بعد اليوم ده الحكم العادي\nيرجع، والدرع ما بيصلحش السبب بنفسه،\nوما بيمنعش الوفيات والمرض والجوع.`
      : 'درع العودة: مفيش درع عودة ممنوح في التقرير ده.';

  return {
    titleAr: 'الغياب — زمن وتسوية ودرع انشقاق',
    trusted: absence?.trusted === true,
    settledSeconds,
    rawSeconds,
    capped,
    excessSeconds,
    dailySettlements: absence?.dailySettlements ?? 0,
    monthlySettlements: absence?.monthlySettlements ?? 0,
    shieldedDefections: absence?.shieldedDefections ?? 0,
    shieldFloor: absence?.shieldFloor ?? 0,
    shieldUntilDay: absence?.shieldUntilDay ?? 0,
    headerSubtitleAr,
    kingdomDaysAr,
    // V3.995 Instinct: each absence block in full under 12
    // words — flatten explicit breaks into separate blocks.
    linesAr: [
      timeLine,
      capLine,
      settlementLine,
      moneyLine,
      shieldLine,
      returnShieldLine,
    ].flatMap((line) => line.split('\n').filter(Boolean)),
  };
}
