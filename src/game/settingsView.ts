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

  const soundLine = input.muted
    ? 'الصوت: المؤثرات مكتومة دلوقتي، فالبناء والتجارة والمكافأة وتغيّر اليوم ورفع المستوى والخطأ والصلاة مش هيطلعوا صوت.'
    : 'الصوت: المؤثرات مفعّلة دلوقتي لبناء وتجارة ومكافأة وتغيّر يوم ورفع مستوى وخطأ وصلاة، وهي نغمات قصيرة مولّدة داخل اللعبة.';
  const soundLimitLine =
    'مفيش مستوى منفصل للموسيقى والمؤثرات ومفيش موسيقى خلفية؛ الزر بيكتم المؤثرات كلها أو يشغّلها، واختيار الكتم داخل حفظ المملكة ويرجع معاه لو الحفظ نجح. والمتصفح ممكن يمنع أول صوت لحد ما تلمس الشاشة أو تضغط زرًا.';

  const graphicsLine = graphicsKnown
    ? `الرسوم: الاختيار ${QUALITY_MODE_NAMES_AR[input.qualityMode!]} والدرجة الشغالة دلوقتي ${QUALITY_TIER_NAMES_AR[input.qualityTier!]}. ${graphicsQualityView(input.qualityMode!, input.qualityTier!).linesAr[0]}`
    : 'الرسوم: الدرجة الشغالة غير معروفة في هذه الشاشة دلوقتي، فمش هنسمي درجة من عندنا.';
  const graphicsLimitLine = graphicsKnown
    ? `${graphicsQualityView(input.qualityMode!, input.qualityTier!).linesAr[1]} اختيار الرسوم محفوظ على الجهاز ده بس، مش داخل حفظ المملكة السحابي، فجهاز تاني ممكن يبدأ باختيار مختلف.`
    : 'اختيار الرسوم محفوظ على الجهاز ده بس، مش داخل حفظ المملكة السحابي، فجهاز تاني ممكن يبدأ باختيار مختلف.';

  const localSaveLine = input.localSaveFailed
    ? 'الحفظ على الجهاز: آخر محاولة حفظ فشلت، فآخر تغييرات ممكن ما تكونش محفوظة. فضّي مساحة أو اسمح للمتصفح بالحفظ وحاول تاني؛ اللعبة مش هتقول «تم الحفظ» عن محاولة فاشلة.'
    : 'الحفظ على الجهاز: مفيش فشل حفظ مسجل دلوقتي. الحفظ التلقائي بيتم بعد التغيير بمهلة قصيرة، وبيحاول يلحق آخر حالة عند إخفاء الصفحة أو إغلاقها، فهو مش كتابة فورية مع كل ضغطة.';
  const cloudLine = !input.signedIn
    ? 'الحفظ السحابي: إنت داخل من غير حساب، فالحفظ على الجهاز ده بس ومفيش نسخة سحابية ترجع منها على جهاز تاني.'
    : input.cloudSyncStatus === 'synced'
      ? `الحفظ السحابي: ${cloudSyncLabelAr(input.cloudSyncStatus)} حسب آخر نتيجة معروفة، وده مش ضمان إن تغيير اللحظة دي وصل السحابة خلاص.`
      : input.cloudSyncStatus === 'pending'
        ? `الحفظ السحابي: ${cloudSyncLabelAr(input.cloudSyncStatus)}، فالنسخة السحابية لسه مش مؤكدة لحد ما النتيجة تتغير.`
        : input.cloudSyncStatus === 'failed'
          ? `الحفظ السحابي: ${cloudSyncLabelAr(input.cloudSyncStatus)}، فاعتمد على حفظ الجهاز لحد ما مزامنة جديدة تنجح.`
          : `الحفظ السحابي: ${cloudSyncLabelAr(input.cloudSyncStatus)} لحد دلوقتي في الجلسة دي، فمفيش تأكيد مزامنة سحابية بعد.`;
  const goldenLine =
    goldenState === 'tampered'
      ? 'الحفظ الذهبي: النسخة الموجودة معدّلة أو تالفة، فالاستعادة مقفولة ومش هنرجع المملكة من ملف مش موثوق.'
      : goldenState === 'none'
        ? 'الحفظ الذهبي: مفيش نقطة رجوع مثبتة بعد؛ تقدر تثبت الحالة الحالية من تحت، والحفظ التلقائي العادي مش هو الحفظ الذهبي.'
        : `الحفظ الذهبي: ${goldenState === 'manual' ? 'تثبيت يدوي' : 'لقطة شهرية تلقائية'} من يوم المملكة ${input.goldenMeta!.gameDay}. الاستعادة رجوع كامل لليوم ده وبتحذف التقدم اللي بعده، وما بتتطبقش إلا لو اتكتبت على الجهاز بنجاح — لو الكتابة فشلت مملكتك الحالية بتفضل زي ما هي. وبدء لعبة جديدة ما بيمسحش الحفظ الذهبي.`;

  return {
    titleAr: 'الإعدادات — صوت ورسوم وحفظ',
    soundOn: !input.muted,
    graphicsKnown,
    localSaveFailed: input.localSaveFailed,
    cloudSyncStatus: input.cloudSyncStatus,
    goldenState,
    linesAr: [
      soundLine,
      soundLimitLine,
      graphicsLine,
      graphicsLimitLine,
      localSaveLine,
      cloudLine,
      goldenLine,
    ],
  };
}
