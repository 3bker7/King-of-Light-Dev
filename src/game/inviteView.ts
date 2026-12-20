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
import { diamondsCountAr, hoursCountAr, minutesCountAr } from './countNounAr';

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
  // Grant law V3.409/V3.446: treasury cost is zero; flat 300 gold
  // is a grant into the treasury, citizen gold + coin reserve are
  // granted too — net treasury change is the flat grant alone.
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

  const linesAr: string[] = [];
  if (ownCode && input.signedIn) {
    linesAr.push(`كودك: «${ownCode}» — رقم حسابك لصديقك.`);
    linesAr.push('إرساله مش ضمان جائزة — لسه مش مؤكد.');
  } else if (ownCode) {
    linesAr.push(`كودك: «${ownCode}» — رقم على جهازك ده بس.`);
    linesAr.push('بتسجيل الدخول يصبح رقم حساب ثابتًا.');
    linesAr.push('إرساله مش ضمان جائزة — لسه مش مؤكد.');
  } else {
    linesAr.push('كودك غير ظاهر الآن — لا رقم ترسله.');
  }
  if (codeClaimed) {
    linesAr.push('كود صديق: جائزته مسجلة مستلمة في حفظك، الصندوق مقفول.');
  } else if (codeReady) {
    linesAr.push('كود صديق: الجائزة جاهزة — اضغط «استلم الجائزة».');
    linesAr.push('لا صرف تلقائي.');
  } else if (!windowKnown) {
    linesAr.push('كود صديق: بداية أول 10 ساعات غير مسجلة.');
    linesAr.push('الصندوق مقفول — لا وعد بفتحه لاحقًا.');
  } else if (boxOpen) {
    linesAr.push(`كود صديق: الصندوق مفتوح، باقي ${hoursCountAr(remainingHours)} و${minutesCountAr(remainingMinutes)}.`);
    linesAr.push('الصيغة 6–80 حرفًا أو رقمًا أو - أو _.');
    linesAr.push('كودك أنت يُرفض — الكتابة تسجل فقط.');
  } else {
    linesAr.push('كود صديق: انتهت أول 10 ساعات، الصندوق مقفول.');
  }
  if (recorded.pendingCode) {
    linesAr.push(`التأكيد: ${recorded.pendingStatusAr}`);
  } else {
    linesAr.push('التأكيد: مفيش كود مسجل عندك.');
    linesAr.push('صاحب الكود لسه مش مؤكد.');
    linesAr.push('الكتابة مش تأكيد — لا موعد مضمون.');
  }
  linesAr.push(`جائزة الكود: ${diamondsCountAr(3)} + 300 ذهب.`);
  linesAr.push('+3 عملات ملك + 3 ذهب/مواطن.');
  linesAr.push(`خبرتها ${xpForClaimedGoal('invite-code')} عند ضغط «استلم الجائزة».`);
  linesAr.push('منحة من اللعبة — لا خصم من الخزينة.');
  linesAr.push('الماس رصيد منحة، غير قابل للصرف الآن.');
  linesAr.push('عملات الملك مغطاة باحتياطي فضة.');
  linesAr.push(`صديق 15 يومًا وساعة يومية: ${diamondsCountAr(7)}.`);
  linesAr.push('+10 ذهب/مواطن، مرة لكل صديق، بلا حد.');
  linesAr.push(`خبرتها ${xpForClaimedGoal('invite-friend')} عند الاستلام.`);
  linesAr.push(`المسجل ${recorded.recordedFriends} — أفضل تقدم ${recorded.bestFriendDays}/15 يوم.`);
  linesAr.push(`الجاهز ${recorded.readyFriends} — المستلم ${recorded.claimedFriends}.`);
  linesAr.push('جائزة الصديق منحة — لا خصم من الخزينة.');
  linesAr.push('مفيش ربط مؤكد يثبت دخول صديق وساعته.');
  linesAr.push('تقدم 15 يومًا لا يُحسب تلقائيًا.');
  linesAr.push('«قبول» مسجل بلا جائزة جاهزة لا يفتح استلامًا.');
  if (lastAttemptAr) linesAr.push(lastAttemptAr.trim());

  return {
    titleAr: 'الدعوة — كودك وجائزتك',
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
    codeCovered: true,
    friendCostSilver,
    friendCovered: true,
    linesAr,
  };
}
