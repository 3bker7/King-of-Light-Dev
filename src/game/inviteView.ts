// V3.339 — invite code/verification/reward honesty.
//
// One live view over the same open-goals state the settings box and
// the challenge cards read and recordOpenGoalEvent /
// claimOpenGoalReward move. What exists today: your own number
// (account uid when signed in, a device-local guest id otherwise),
// a first-10-hours box that only RECORDS a typed friend code as
// pending, and two exact reward tables paid only on a manual press
// from the treasury once a goal is actually ready. What does not
// exist: any trusted verification that a friend account issued the
// code, and any trusted link proving a friend's 15 login days and
// daily hour — so typing a code never makes a reward ready, friend
// progress never counts itself, and no date is promised. A stored
// 'accepted' status with no ready goal behind it is not proof
// either. No numbers change.
import {
  INVITE_CODE_WINDOW_MS,
  goalRewardCostAr,
  inviteCodeBoxOpen,
  inviteRecordedView,
  openGoalRewardCostSilver,
  sanitizeOpenGoalsOnHydrate,
  xpForClaimedGoal,
  type OpenGoalsState,
} from './openGoals';

export interface InviteCodeVerificationRewardView {
  titleAr: string;
  ownCode: string | null;
  ownCodeIsAccount: boolean;
  windowKnown: boolean;
  boxOpen: boolean;
  windowRemainingMs: number;
  pendingCode: string | null;
  canCorrect: boolean;
  codeReady: boolean;
  codeClaimed: boolean;
  recordedFriends: number;
  bestFriendDays: number;
  readyFriends: number;
  claimedFriends: number;
  citizens: number;
  treasurySilver: number;
  codeTreasuryCostSilver: number;
  codePalaceGrantGold: number;
  palaceGold: number;
  codeNetTreasuryDeltaSilver: number;
  codeCovered: boolean;
  friendCostSilver: number;
  friendCovered: boolean;
  linesAr: string[];
}

const clean = (v: number): number =>
  Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;

export function inviteCodeVerificationRewardView(input: {
  goals: OpenGoalsState | undefined;
  nowMs: number;
  ownPlayerId?: string | null;
  signedIn: boolean;
  citizens: number;
  treasurySilverTotal: number;
  palaceGold?: number;
  coinPriceSilver: number;
}): InviteCodeVerificationRewardView {
  const s = input.goals
    ? sanitizeOpenGoalsOnHydrate(input.goals)
    : sanitizeOpenGoalsOnHydrate(undefined);
  const nowMs = Number.isFinite(input.nowMs) ? input.nowMs : 0;
  const recorded = inviteRecordedView(s, nowMs);
  const ownCode = input.ownPlayerId?.trim() ? input.ownPlayerId.trim() : null;
  const windowKnown = s.accountCreatedMs > 0;
  const boxOpen = inviteCodeBoxOpen(s, nowMs);
  const windowRemainingMs = windowKnown
    ? Math.max(0, s.accountCreatedMs + INVITE_CODE_WINDOW_MS - nowMs)
    : 0;
  const codeReady = s.ready.includes('invite-code');
  const codeClaimed = s.claimed.includes('invite-code');
  const citizens = clean(input.citizens);
  const treasurySilver = clean(input.treasurySilverTotal);
  const coinPriceSilver = clean(input.coinPriceSilver);
  // The exact tables claimOpenGoalReward pays, costed by the same
  // formula the reducer gates on. V3.355: the flat 300 gold is a
  // People's Palace grant into the treasury (gated on palace
  // gold), while the treasury funds only citizen gold + coin
  // reserve — so the disclosed net is the real treasury change.
  const codeTreasuryCostSilver = openGoalRewardCostSilver(
    { coins: 3, goldPerCitizen: 3, silverPerCitizen: 0, goldFlat: 300 },
    citizens, coinPriceSilver);
  const codePalaceGrantGold = 300;
  const palaceGold = clean(input.palaceGold ?? 0);
  const codeNetTreasuryDeltaSilver =
    codePalaceGrantGold * 100 - codeTreasuryCostSilver;
  const friendCostSilver = openGoalRewardCostSilver(
    { coins: 0, goldPerCitizen: 10, silverPerCitizen: 0, goldFlat: 0 },
    citizens, coinPriceSilver);
  const remainingHours = Math.floor(windowRemainingMs / 3600000);
  const remainingMinutes = Math.floor((windowRemainingMs % 3600000) / 60000);
  const lastAttemptAr = s.inviteCodeStatus && s.inviteCodeStatus !== 'pending'
    ? ` آخر محاولة مسجلة عندك: ${{
        accepted: 'قبول مسجل', already: 'الكود مستخدم قبل كده',
        self: 'كودك أنت', late: 'بعد أول 10 ساعات',
        invalid: 'صيغة مش صحيحة', duplicate: 'اتسجل قبل كده',
      }[s.inviteCodeStatus]}${recorded.pendingCode ? '، والكود المسجل لسه موجود زي ما هو' : ''}.`
    : '';

  const linesAr = [
    ownCode
      ? input.signedIn
        ? `كودك: «${ownCode}» وهو رقم حسابك اللي تبعته لصديقك. إرساله لوحده مش بيضمن جائزة لحد، لأن التحقق الموثوق من الدعوة لسه مش موجود في اللعبة.`
        : `كودك: «${ownCode}» وهو رقم محلي على الجهاز ده بس، مش رقم حساب؛ لو سجلت دخول هيبقى عندك رقم حساب ثابت وهيتغير الرقم اللي تبعته. وإرساله لوحده مش بيضمن جائزة لحد، لأن التحقق الموثوق من الدعوة لسه مش موجود.`
      : 'كودك: مش ظاهر دلوقتي، فمفيش رقم تبعته لصديقك من هنا.',
    codeClaimed
      ? 'كود صديق: جائزته اتستلمت خلاص، وهي مرة واحدة بس والصندوق مقفول.'
      : codeReady
        ? 'كود صديق: الجائزة جاهزة فعلًا دلوقتي — اضغط «استلم الجائزة» من الأهداف بنفسك، ومفيش صرف تلقائي.'
        : !windowKnown
          ? 'كود صديق: بداية أول 10 ساعات مش مسجلة عندك، فالصندوق مقفول ومش بيفتح من هنا؛ ده مش وعد إنه هيفتح بعدين.'
          : boxOpen
            ? `كود صديق: الصندوق مفتوح وباقي ${remainingHours} ساعة و${remainingMinutes} دقيقة من أول 10 ساعات. الصيغة 6 لـ80 حرف أو رقم أو - أو _، وكودك أنت بيترفض، والكتابة بتسجل الكود بس.`
            : 'كود صديق: أول 10 ساعات خلصت والصندوق اتقفل للأبد، فمفيش كود جديد بيتحسب.',
    recorded.pendingCode
      ? `التحقق: ${recorded.pendingStatusAr}`
      : 'التحقق: مفيش كود مسجل عندك دلوقتي. التحقق الموثوق اللي يثبت إن حساب صديق هو صاحب الكود لسه مش موجود، فكتابة أي كود مش إثبات ومفيش معاد مضمون للجائزة.',
    `جائزة الكود: 3 ماس مسجّل + 300 ذهب + 3 عملات ملك + 3 ذهب لكل مواطن، وخبرتها ${xpForClaimedGoal('invite-code')} عند الاستلام المدفوع بس. ` +
      `تمويلها: الـ300 ذهب منحة من قصر الشعب لخزينة المملكة (القصر عنده ${palaceGold} ذهب دلوقتي)، ` +
      `وخزينة المملكة بتمول ذهب المواطنين واحتياطي العملات بتكلفة ${goalRewardCostAr(codeTreasuryCostSilver)} على ${citizens} مواطن وسعر عملة ${coinPriceSilver} فضة، ` +
      `فصافي تغير الخزينة ${codeNetTreasuryDeltaSilver >= 0 ? `زيادة ${goalRewardCostAr(codeNetTreasuryDeltaSilver)}` : `خصم ${goalRewardCostAr(-codeNetTreasuryDeltaSilver)}`}؛ خزانتك ${goalRewardCostAr(treasurySilver)} ` +
      `${codeTreasuryCostSilver <= treasurySilver && palaceGold >= codePalaceGrantGold ? 'والقصر مكفيين دلوقتي' : 'أو القصر مش مكفي دلوقتي، ولو الجائزة بقت جاهزة هتفضل قابلة للاستلام من غير صرف جزئي لحد ما المصدرين يكفوا'}. ` +
      'الماس رصيد منحة مسجّل مش قابل للصرف دلوقتي، وعملات الملك بتتغطى باحتياطي فضة.',
    `صديق يكمل 15 يوم: كل صديق يدخل 15 يوم ويكمل ساعة اللعب في نفس الأيام جائزته 7 ماس مسجّل + 10 ذهب لكل مواطن وخبرتها ${xpForClaimedGoal('invite-friend')}، مرة واحدة لكل صديق وبلا حد لعدد الأصدقاء. ` +
      `المسجل عندك دلوقتي ${recorded.recordedFriends} صديق وأفضل تقدم مسجل ${recorded.bestFriendDays}/15 يوم، والجاهز ${recorded.readyFriends} والمستلم ${recorded.claimedFriends}. ` +
      `تكلفة جائزة الصديق الواحد من الخزينة دلوقتي ${goalRewardCostAr(friendCostSilver)} وخزانتك ${friendCostSilver <= treasurySilver ? 'مكفياها' : 'مش مكفياها، والجاهز منها يفضل قابلًا للاستلام من غير خصم جزئي'}.`,
    'حدود معلنة: لسه مفيش ربط موثوق يثبت دخول صديق وإكماله الساعة، فتقدم الـ15 يوم مش بيتحسب تلقائيًا والتسجيل اللي عندك مش إثبات. ' +
      `وحالة «قبول» مسجلة من غير جائزة جاهزة وراها مش بتفتح استلام.${lastAttemptAr}`,
  ];

  return {
    titleAr: 'الدعوة — كود وتحقق وجائزة',
    ownCode,
    ownCodeIsAccount: !!ownCode && input.signedIn,
    windowKnown,
    boxOpen,
    windowRemainingMs,
    pendingCode: recorded.pendingCode,
    canCorrect: recorded.canCorrect,
    codeReady,
    codeClaimed,
    recordedFriends: recorded.recordedFriends,
    bestFriendDays: recorded.bestFriendDays,
    readyFriends: recorded.readyFriends,
    claimedFriends: recorded.claimedFriends,
    citizens,
    treasurySilver,
    codeTreasuryCostSilver,
    codePalaceGrantGold,
    palaceGold,
    codeNetTreasuryDeltaSilver,
    codeCovered: codeTreasuryCostSilver <= treasurySilver && palaceGold >= codePalaceGrantGold,
    friendCostSilver,
    friendCovered: friendCostSilver <= treasurySilver,
    linesAr,
  };
}
