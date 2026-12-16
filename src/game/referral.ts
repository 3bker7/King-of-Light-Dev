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

  const linesAr: string[] = [
    'رابط دعوة من الإعدادات: صديقك يفتح الرابط ويسجل دخوله، فتتسجل الدعوة تلقائيًا وتكسبوا انتوا الاتنين. من غير تسجيل دخول مفيش تسجيل ومفيش جائزة.',
    `جائزة الداعي: 10 ماس مسجّل + 3 ذهب لكل مواطن (عندك ${citizens} مواطن دلوقتي يعني ${inviterGold} ذهب لو استلمت دلوقتي، والعدد بيتحسب لحظة الضغط).`,
    `جائزة المدعو: 20 ماس مسجّل + سكن الفراعنة بكامل محتوياته ملكية دائمة + 500 ذهب + 3 ذهب لكل مواطن (يعني ${inviteeGold} ذهب على عدد مواطنيك الحالي كمثال، وبيتحسب على مواطنيه هو لحظة ضغطه).`,
    'الصرف مش تلقائي: الجائزة بتظهر جاهزة وكل واحد يضغط «استلم الجائزة» بنفسه. التمويل منحة مسجّلة في الدفتر، مش خصم من خزينة المستلم. الماس رصيد منحة مسجّل، مش عملة قابلة للصرف دلوقتي.',
    `حد يومي: كل داعٍ يقدر يسجل ${REFERRAL_DAILY_CAP} دعوات في اليوم الواحد، وفوق الحد التسجيل بيترفض برسالة واضحة. والدعوة مرة واحدة لكل حساب جديد، ولازم حساب Google ببريد موثّق وأول مملكة سحابية للحساب — الحساب القديم اللي عنده مملكة ما يقدرش ياخد جائزة المدعو.`,
    'حد معلن بصراحة: النظام يثبت إن الحساب جديد ومختلف، لكنه ما يقدرش يثبت إن حسابين مش لنفس الإنسان.',
  ];

  if (!published) {
    linesAr.push('رابط الدعوة لسه مش مفتوح: قواعد الإحالة جاهزة ومستنية نشرها، فمفيش رابط يتبعت دلوقتي ومفيش دعوة بتتسجل. أول ما تتفتح هيظهر رابطك هنا.');
  } else if (!input.signedIn) {
    linesAr.push('سجل دخولك عشان يظهر رابط دعوتك الخاص وعدد اللي دعوتهم وجوائزك الجاهزة.');
  } else {
    linesAr.push(input.invitedCount === null || input.invitedCount === undefined
      ? 'عدد اللي دعوتهم: مش معروف دلوقتي لإن القراءة ما اتأكدتش.'
      : `عدد اللي دعوتهم وسجلوا دخولهم: ${Math.max(0, Math.floor(input.invitedCount))}.`);
    const ready = input.readyGrants ?? [];
    linesAr.push(ready.length
      ? `عندك ${ready.length} جائزة إحالة جاهزة للاستلام تحت — اضغط «استلم الجائزة» بنفسك.`
      : 'مفيش جائزة إحالة جاهزة للاستلام دلوقتي.');
  }

  // Old invite-code system: ended, honestly. Pending codes were
  // never verified and do not convert; a reward already ready
  // stays claimable (no confiscation); claimed stays history.
  if (s.inviteCodePending) {
    linesAr.push(`نظام كود الدعوة القديم انتهى وحلّ محله رابط الإحالة. الكود المسجل عندك «${s.inviteCodePending}» كان مجرد تسجيل محلي ما اتحققش أبدًا، فمش هيتحول لجائزة ومفيش تحويل تلقائي.`);
  } else {
    linesAr.push('نظام كود الدعوة القديم انتهى وحلّ محله رابط الإحالة، والأكواد المعلقة ما اتحققتش أبدًا فمش هتتحول لجوائز.');
  }
  if (s.ready.includes('invite-code')) {
    linesAr.push('جائزة كودك القديمة جاهزة فعلًا ولسه قابلة للاستلام من الأهداف — مش هتتصادر.');
  } else if (s.claimed.includes('invite-code')) {
    linesAr.push('جائزة كودك القديمة اتستلمت خلاص وبقيت في تاريخك.');
  }
  const readyFriends = s.ready.filter((id) => id.startsWith('invite-friend:')).length;
  if (readyFriends > 0) {
    linesAr.push(`عندك ${readyFriends} جائزة صديق قديمة جاهزة ولسه قابلة للاستلام من الأهداف — مش هتتصادر، ومفيش تقدم جديد بيتحسب في النظام القديم.`);
  }

  return { titleAr: 'الإحالة — رابط دعوة وجائزة للطرفين', link, linesAr };
}
