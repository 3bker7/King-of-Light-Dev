// V3.364 — referral link system (replaces the invite code,
// Ahmed 2026-12-16). Pure logic: reward table, pending-ref
// storage shape, link building and the one honest settings /
// challenge view. Firestore I/O lives in src/net/referral.ts;
// the candidate rules (referralClaims / referralStats +
// source=='referral' grants) are NOT published yet, so the gate
// below stays closed and the link stays hidden/disabled with the
// reason stated — never a dead button presented as working.
//
// Ahmed's exact table: inviter 10 diamonds + 3 gold per citizen;
// invitee 20 diamonds + Pharaonic pack with all its contents +
// 500 gold + 3 gold per citizen. Registration is automatic on
// the invitee's first signed-in entry; payout is NOT — each side
// presses «استلم الجائزة» and the citizen gold is computed from
// the recipient's citizen count at the press, shown before it.
// Funding is a recorded grant in the ledger (like admin/promo
// grants), never a deduction from the recipient's treasury.
//
// Declared limit, stated to the player: the rules prove a NEW
// DIFFERENT Google account (verified email + first cloud
// kingdom + one claim forever + 10 registrations per inviter
// per server day), never that two accounts are different humans.
import {
  sanitizeOpenGoalsOnHydrate,
  type OpenGoalsState,
} from './openGoals';
import {
  citizensCountAr, countedVerbAr, diamondsCountAr, oldFriendPrizesCountAr,
  playersCountAr, readyReferralPrizesCountAr,
} from './countNounAr';

/** Flip ONLY after Ahmed publishes the candidate rules. */
export const REFERRAL_RULES_PUBLISHED = false;

export const REFERRAL_DAILY_CAP = 10;
export const REFERRAL_INVITER_REWARD = {
  diamonds: 10, goldPerCitizen: 3,
} as const;
export const REFERRAL_INVITEE_REWARD = {
  diamonds: 20, goldFlat: 500, goldPerCitizen: 3,
  packageId: 'pharaonic',
} as const;
export const REFERRAL_INVITER_LABEL_AR = 'جائزة إحالة — دعوت صديقًا';
export const REFERRAL_INVITEE_LABEL_AR = 'جائزة إحالة — انضممت بدعوة صديق';

export const PENDING_REFERRAL_KEY = 'noor:pending-referral-ref';

const REF_UID_RE = /^[A-Za-z0-9_-]{1,128}$/;

export function sanitizeReferralRef(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const v = raw.trim();
  return REF_UID_RE.test(v) ? v : null;
}

export function referralLink(origin: string, uid: string): string {
  const base = origin.replace(/\/+$/, '');
  return `${base}/?ref=${encodeURIComponent(uid)}`;
}

export function referralGrantId(inviteeUid: string, side: 'inviter' | 'invitee'): string {
  return `referral_${inviteeUid}_${side}`;
}

/** Gold a ready referral grant pays at the press, for the
 *  recipient's citizen count right now. Shown before the press;
 *  the same formula applyRecordedGrant pays. */
export function referralGrantGold(
  reward: { goldFlat?: number; goldPerCitizen?: number },
  citizens: number,
): number {
  const c = Number.isFinite(citizens) ? Math.max(0, Math.floor(citizens)) : 0;
  const flat = Number.isFinite(reward.goldFlat) ? Math.max(0, Math.floor(reward.goldFlat!)) : 0;
  const per = Number.isFinite(reward.goldPerCitizen)
    ? Math.max(0, Math.floor(reward.goldPerCitizen!)) : 0;
  return flat + per * c;
}

export interface ReadyReferralGrantView {
  id: string;
  labelAr: string;
  summaryAr: string;
}

export interface ReferralView {
  titleAr: string;
  /** The shareable link; null while the gate is closed or guest. */
  link: string | null;
  /** Disabled-button label when link is null; never promises
   *  sign-in reveals a link while the gate is closed (V3.944). */
  linkButtonAr: string;
  linesAr: string[];
}

export function referralView(input: {
  rulesPublished?: boolean;
  signedIn: boolean;
  ownUid?: string | null;
  origin?: string;
  invitedCount?: number | null;
  readyGrants?: ReadyReferralGrantView[];
  goals?: OpenGoalsState;
  citizens: number;
}): ReferralView {
  const published = input.rulesPublished ?? REFERRAL_RULES_PUBLISHED;
  const citizens = Number.isFinite(input.citizens)
    ? Math.max(0, Math.floor(input.citizens)) : 0;
  const inviterGold = referralGrantGold(REFERRAL_INVITER_REWARD, citizens);
  const inviteeGold = referralGrantGold(REFERRAL_INVITEE_REWARD, citizens);
  const s = sanitizeOpenGoalsOnHydrate(input.goals);
  const link = published && input.signedIn && input.ownUid
    ? referralLink(input.origin ?? '', input.ownUid)
    : null;

  // V3.971: while the gate is closed the mechanism is stated
  // conditionally («عند الفتح») — present tense promised a
  // working link and registration that cannot happen now.
  const linesAr: string[] = [
    published
      ? 'صديقك يفتح الرابط ويسجل دخوله.'
      : 'عند الفتح: صديقك يفتح الرابط ويسجل.',
    published
      ? 'الدعوة تتسجل تلقائيًا، وتكسبان معًا.'
      : 'عند الفتح تتسجل الدعوة وتكسبان معًا.',
    'بلا تسجيل دخول: لا تسجيل ولا جائزة.',
    `الداعي: ${diamondsCountAr(REFERRAL_INVITER_REWARD.diamonds)} + 3 ذهب/مواطن.`,
    // V3.1930: name the counted noun. V3.2053: header agrees
    // with its count («مواطنك: 11 مواطنًا», plural kept at 3).
    `${countedVerbAr(citizens, 'مواطنك', 'مواطناك', 'مواطنوك')}: ${citizensCountAr(citizens)} — مثالك الآن ${inviterGold} ذهب.`,
    'العدد يُحسب لحظة الضغط.',
    `المدعو: ${diamondsCountAr(REFERRAL_INVITEE_REWARD.diamonds)} + سكن الفراعنة دائمًا.`,
    'السكن خمسة مباني وأرضية بس.',
    '+500 ذهب + 3 ذهب/مواطن.',
    `مثال على مواطنيك: ${inviteeGold} ذهب.`,
    'يُحسب على مواطنيه لحظة ضغطه.',
    'الصرف يدوي: كلٌّ يضغط «استلم الجائزة».',
    'التمويل منحة مسجلة، لا خصم من الخزينة.',
    'الماس رصيد منحة، غير قابل للصرف الآن.',
    `حد يومي: ${REFERRAL_DAILY_CAP} دعوات لكل داعٍ.`,
    'فوق الحد يُرفض التسجيل برسالة واضحة.',
    'مرة واحدة لكل حساب جديد.',
    'يلزم حساب Google مؤكد البريد وأول مملكة.',
    'الحساب القديم لا يأخذ جائزة المدعو.',
    'اللعبة تتأكد إنه حساب جديد مختلف.',
    'لا يثبت أن الحسابين لإنسانين مختلفين.',
  ];

  if (!published) {
    linesAr.push('الرابط غير مفتوح: القواعد تنتظر النشر.');
    linesAr.push('لا رابط يُرسل ولا دعوة تُسجل الآن.');
    linesAr.push('عند الفتح سيظهر رابطك هنا.');
  } else if (!input.signedIn) {
    linesAr.push('سجل دخولك ليظهر رابطك وجوائزك الجاهزة.');
  } else {
    linesAr.push(input.invitedCount === null || input.invitedCount === undefined
      ? 'عدد اللي دعوتهم: مش معروف دلوقتي لإن القراءة ما اتأكدتش.'
      : `اللي دعوتهم وسجلوا: ${playersCountAr(Math.max(0, Math.floor(input.invitedCount)))}.`);
    const ready = input.readyGrants ?? [];
    linesAr.push(ready.length
      ? `عندك ${readyReferralPrizesCountAr(ready.length)} — اضغط «استلم الجائزة».`
      : 'مفيش جائزة إحالة جاهزة للاستلام دلوقتي.');
  }

  // Old invite-code system: ended, honestly. Pending codes were
  // never verified and do not convert; a reward already ready
  // stays claimable (no confiscation); claimed stays history.
  if (s.inviteCodePending) {
    linesAr.push(published ? 'نظام الكود القديم انتهى — البديل رابط الإحالة.'
      : 'نظام الكود القديم انتهى — البديل رابط الإحالة عند فتحه.');
    linesAr.push(`كودك «${s.inviteCodePending}» على جهازك وغير متأكد، لا يتحول لجائزة.`);
  } else {
    linesAr.push(published ? 'نظام الكود القديم انتهى — البديل رابط الإحالة.'
      : 'نظام الكود القديم انتهى — البديل رابط الإحالة عند فتحه.');
    linesAr.push('الأكواد المعلقة مش مؤكدة، مفيش جوائز منها.');
  }
  if (s.ready.includes('invite-code')) {
    linesAr.push('جائزة كودك القديمة جاهزة بالأهداف — لا تُصادر.');
  } else if (s.claimed.includes('invite-code')) {
    linesAr.push('جائزة كودك القديمة مسجلة مستلمة في حفظك.');
  }
  const readyFriends = s.ready.filter((id) => id.startsWith('invite-friend:')).length;
  if (readyFriends > 0) {
    linesAr.push(`عندك ${oldFriendPrizesCountAr(readyFriends)} بالأهداف.`);
    linesAr.push('لا تُصادر — ولا تقدم جديد بالدعوة القديمة.');
  }

  const linkButtonAr = !published
    ? 'رابط الدعوة لسه مش مفتوح'
    : 'سجل دخولك عشان يظهر رابط دعوتك';
  // V3.1003: while the gate is closed the title itself must
  // declare it — «رابط دعوة وجائزة للطرفين» promised a link
  // and a prize that cannot exist now.
  const titleAr = published
    ? 'الإحالة — رابط دعوة وجائزة للطرفين'
    : 'الإحالة — لسه مش مفتوحة';
  return { titleAr, link, linkButtonAr, linesAr };
}
