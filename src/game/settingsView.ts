// V3.327 — one honest settings view: sound / graphics / save.
// Every line is derived from the same live values the settings
// controls read (mute state, quality mode/tier, local-save failure,
// cloud-sync status, golden slot) — never a second description
// that can drift. It declares the limits plainly: sound is short
// generated effects with one mute, not separate music/effects
// volume; the graphics choice lives on this device, not in the
// cloud kingdom; autosave is deferred and can fail, and the cloud
// status is the last known result, not a live guarantee.
import type { GoldenSaveMeta } from './goldenSave';
import {
  QUALITY_MODE_NAMES_AR,
  QUALITY_TIER_NAMES_AR,
  graphicsQualityView,
  type QualityMode,
  type QualityTier,
} from './qualityGovernor';
import { cloudSyncLabelAr } from './saveIndicator';
import type { CloudSyncStatus } from '../net/worldTypes';

export interface SettingsSoundGraphicsSaveInput {
  muted: boolean;
  qualityMode?: QualityMode;
  qualityTier?: QualityTier;
  signedIn: boolean;
  localSaveFailed: boolean;
  cloudSyncStatus: CloudSyncStatus;
  goldenMeta: GoldenSaveMeta | null;
  goldenTampered: boolean;
}

export interface SettingsSoundGraphicsSaveView {
  titleAr: string;
  soundOn: boolean;
  graphicsKnown: boolean;
  localSaveFailed: boolean;
  cloudSyncStatus: CloudSyncStatus;
  goldenState: 'none' | 'manual' | 'auto' | 'tampered';
  linesAr: string[];
}

export function settingsSoundGraphicsSaveView(
  input: SettingsSoundGraphicsSaveInput
): SettingsSoundGraphicsSaveView {
  const graphicsKnown =
    input.qualityMode !== undefined && input.qualityTier !== undefined;
  const goldenState = input.goldenTampered
    ? 'tampered'
    : input.goldenMeta
      ? input.goldenMeta.kind
      : 'none';

  const linesAr: string[] = [];
  linesAr.push(input.muted
    ? 'الصوت: المؤثرات مكتومة الآن.'
    : 'الصوت: المؤثرات مفعّلة الآن.');
  linesAr.push('لبناء وتجارة ومكافأة ويوم ومستوى وخطأ وصلاة.');
  linesAr.push('نغمات قصيرة مولّدة داخل اللعبة.');
  linesAr.push('لا مستوى منفصل للموسيقى والمؤثرات.');
  linesAr.push('لا موسيقى خلفية — الزر يكتم الكل أو يشغّله.');
  linesAr.push('الكتم داخل حفظ المملكة، يرجع معه.');
  linesAr.push('المتصفح قد يمنع أول صوت حتى تلمس الشاشة.');

  if (graphicsKnown) {
    linesAr.push(`الرسوم: اختيارك ${QUALITY_MODE_NAMES_AR[input.qualityMode!]}.`);
    linesAr.push(`الدرجة الشغالة الآن ${QUALITY_TIER_NAMES_AR[input.qualityTier!]}.`);
    linesAr.push(...graphicsQualityView(input.qualityMode!, input.qualityTier!).linesAr);
  } else {
    linesAr.push('الرسوم: الدرجة الشغالة غير معروفة هنا.');
    linesAr.push('لن نسمي درجة من عندنا.');
  }
  linesAr.push('اختيار الرسوم محفوظ على هذا الجهاز فقط.');
  linesAr.push('ليس داخل حفظ المملكة السحابي.');
  linesAr.push('جهاز آخر قد يبدأ باختيار مختلف.');

  if (input.localSaveFailed) {
    linesAr.push('حفظ الجهاز: آخر محاولة فشلت.');
    linesAr.push('آخر تغييرات قد لا تكون محفوظة.');
    linesAr.push('فضّي مساحة أو اسمح بالحفظ وحاول ثانية.');
    linesAr.push('لن نقول «تم الحفظ» عن محاولة فاشلة.');
  } else {
    linesAr.push('حفظ الجهاز: لا فشل مسجل الآن.');
    linesAr.push('الحفظ التلقائي بعد التغيير بمهلة قصيرة.');
    linesAr.push('يلحق آخر حالة عند إخفاء الصفحة أو إغلاقها.');
    linesAr.push('ليس كتابة فورية مع كل ضغطة.');
  }
  if (!input.signedIn) {
    linesAr.push('الحفظ السحابي: دخلت بلا حساب.');
    linesAr.push('الحفظ على هذا الجهاز فقط.');
    linesAr.push('لا نسخة سحابية لجهاز آخر.');
  } else if (input.cloudSyncStatus === 'synced') {
    linesAr.push(`الحفظ السحابي: ${cloudSyncLabelAr(input.cloudSyncStatus)} — آخر نتيجة معروفة.`);
    linesAr.push('ليس ضمانًا أن تغيير الآن وصل.');
  } else if (input.cloudSyncStatus === 'pending') {
    linesAr.push(`الحفظ السحابي: ${cloudSyncLabelAr(input.cloudSyncStatus)}.`);
    linesAr.push('النسخة السحابية غير مؤكدة بعد.');
  } else if (input.cloudSyncStatus === 'failed') {
    linesAr.push(`الحفظ السحابي: ${cloudSyncLabelAr(input.cloudSyncStatus)}.`);
    linesAr.push('اعتمد على حفظ الجهاز حتى تنجح مزامنة.');
  } else {
    linesAr.push(`الحفظ السحابي: ${cloudSyncLabelAr(input.cloudSyncStatus)} في هذه الجلسة.`);
    linesAr.push('لا تأكيد مزامنة سحابية بعد.');
  }
  if (goldenState === 'tampered') {
    linesAr.push('الحفظ الذهبي: النسخة معدّلة أو تالفة.');
    linesAr.push('الاستعادة مقفولة — ملف غير موثوق.');
  } else if (goldenState === 'none') {
    linesAr.push('الحفظ الذهبي: لا نقطة رجوع مثبتة بعد.');
    linesAr.push('ثبّت الحالة الحالية من أسفل.');
    linesAr.push('الحفظ التلقائي العادي ليس الذهبي.');
  } else {
    linesAr.push(`الحفظ الذهبي: ${goldenState === 'manual' ? 'تثبيت يدوي' : 'لقطة شهرية تلقائية'}.`);
    linesAr.push(`من يوم المملكة ${input.goldenMeta!.gameDay}.`);
    linesAr.push('الاستعادة رجوع كامل لذلك اليوم.');
    linesAr.push('تحذف التقدم الذي بعده.');
    linesAr.push('تُطبق فقط إن كُتبت على الجهاز بنجاح.');
    linesAr.push('إن فشلت الكتابة تبقى مملكتك كما هي.');
    linesAr.push('لعبة جديدة لا تمسح الحفظ الذهبي.');
  }

  return {
    titleAr: 'الإعدادات — صوت ورسوم وحفظ',
    soundOn: !input.muted,
    graphicsKnown,
    localSaveFailed: input.localSaveFailed,
    cloudSyncStatus: input.cloudSyncStatus,
    goldenState,
    linesAr,
  };
}
