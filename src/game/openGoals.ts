/**
 * V3.167 — Ahmed's OPEN daily / weekly / monthly goals (2026-12-13).
 * No fixed "build a tree" orders: any resource, any building, any
 * player counts. Rewards are exactly Ahmed's table: royal coins
 * (عملة ملكية), royal gold grants per citizen, silver per citizen,
 * and diamonds. Progress is recorded only from real events the
 * reducer observed (real-clock play, warehouse inflow on ticks,
 * successful market actions, approved citizen projects, new
 * buildings, explicit player-trade / alliance / investment events
 * from the world layer). Nothing is claimed twice per period.
 */
import { formatCoinsAr } from './kingsCoin';
import { formatGoldAmountAr, formatSilverAr } from './silver';
import { actionsCountAr, citizensCountAr, citizensObjectCountAr, coinsCountAr, daysCountAr, diamondsCountAr, goalsCountAr, minutesCountAr, minutesObjectCountAr, monthlyPrizesCountAr, playersCountAr, prizesCountAr, diamondsRewardAr, resourcesCountAr, royalCoinsCountAr, typesCountAr } from './countNounAr';

export interface OpenGoalsState {
  dayKey: string; weekKey: string; monthKey: string;
  collectedDay: number; collectedWeek: number; collectedMonth: number;
  loginDaysMonth: string[];
  tradePlayersDay: string[]; tradePlayersMonth: string[];
  investedGoldTotal: number;
  employmentBaseline: number; employmentTarget: number;
  allianceClaimed: boolean;
  claimed: string[];
  /** Completed but NOT yet collected (Ahmed 2026-12-15): a goal
   *  reward is paid only when the player presses «استلم الجائزة».
   *  Period ready ids expire with their period; non-period ones
   *  (invest / alliance / invite) stay claimable. */
  ready: string[];
  dailyActions: number; dailyKinds: string[]; dailyKindCounts: Record<string, number>; dailyLocalTrades: number; dailyContracts: number; dailyInvestGold: number; dailyEmployedBaseline: number; receipts: string[]; lastGoalMs: number;
  accountCreatedMs: number; dailyGoalIds: string[]; inviteFriends: Record<string, { loginDays: string[]; hourDays: string[] }>;
  /** V3.255: last invite-code attempt outcome, so the button never
   *  fails silently. Accepted still pays only on manual claim. */
  inviteCodeStatus?: 'accepted' | 'pending' | 'already' | 'self' | 'late' | 'invalid' | 'duplicate';
  inviteCodeRedeemedBy?: string; inviteCodeStatusMs?: number;
  /** V3.264: a code typed locally is only recorded here, pending a
   *  trusted owner verification that does not exist yet. Typing a
   *  well-formed string never makes the reward ready. */
  inviteCodePending?: string; inviteCodePendingMs?: number;
}
export type OpenGoalRewardKind = 'coins' | 'goldPerCitizen' | 'silverPerCitizen' | 'diamonds' | 'goldFlat';
export interface OpenGoalReward { coins: number; goldPerCitizen: number; silverPerCitizen: number; diamonds: number; goldFlat: number; labelsAr: string[] }
export interface OpenGoalEvent {
  collected?: number; playedMsToday?: number;
  tradePlayerId?: string; allianceMembers?: number;
  worldSell?: boolean; worldBuy?: boolean;
  investGold?: number; buildingsBuilt?: number; employed?: number;
  actionKind?: string; localTrade?: boolean; contractAction?: boolean; helpNeighbor?: boolean; receiptId?: string;
  inviteCode?: string; ownPlayerId?: string; inviteFriendId?: string; inviteFriendLoginDay?: string; inviteFriendHourDone?: boolean;
}
const emptyReward = (): OpenGoalReward => ({ coins: 0, goldPerCitizen: 0, silverPerCitizen: 0, diamonds: 0, goldFlat: 0, labelsAr: [] });
export const INVITE_CODE_WINDOW_MS = 10 * 3600000;
export function inviteCodeBoxOpen(g: OpenGoalsState | undefined, nowMs: number): boolean {
  if (!g || !g.accountCreatedMs) return false;
  return nowMs - g.accountCreatedMs <= INVITE_CODE_WINDOW_MS
    && !g.claimed.includes('invite-code') && !g.ready.includes('invite-code');
}
const INVITE_CODE_RE = /^[A-Za-z0-9_-]{6,80}$/;
/** V3.301: one honest invite view — what is merely recorded here
 *  versus what still waits for a trusted verification/link that
 *  does not exist yet. No producer sends inviteFriendId today, so
 *  friend 15-day progress never counts automatically; a typed code
 *  is a local record, not proof a friend account issued it. */
export interface InviteRecordedView {
  pendingCode: string | null; pendingAtMs: number; canCorrect: boolean;
  recordedFriends: number; bestFriendDays: number;
  readyFriends: number; claimedFriends: number;
  pendingStatusAr: string; friendStatusAr: string;
}
export function inviteRecordedView(
  g: OpenGoalsState | undefined, nowMs?: number,
): InviteRecordedView {
  const s = g ? sanitizeOpenGoalsOnHydrate(g) : createOpenGoalsState();
  const pendingCode = s.inviteCodePending ?? null;
  const pendingAtMs = s.inviteCodePendingMs ?? 0;
  const canCorrect = nowMs !== undefined && inviteCodeBoxOpen(s, nowMs);
  const day = pendingAtMs > 0
    ? ` يوم ${new Date(pendingAtMs).toISOString().slice(0, 10)}` : '';
  const pendingStatusAr = pendingCode
    ? `الكود «${pendingCode}»${day} مسجل — مش تأكيد رسمي بعد${nowMs === undefined ? '' : canCorrect ? '، التصحيح مفتوح.' : '، التصحيح انتهى.'}`
    : '';
  const friends = Object.entries(s.inviteFriends);
  const bestFriendDays = Math.max(0, ...friends.map(([, f]) =>
    Math.min(f.loginDays.length, f.hourDays.filter((d) => f.loginDays.includes(d)).length)));
  const readyFriends = s.ready.filter((id) => id.startsWith('invite-friend:')).length;
  const claimedFriends = friends.filter(([fid]) =>
    s.claimed.includes(`invite-friend:${fid}`)).length;
  const friendStatusAr = readyFriends > 0
    ? 'اكتمل. اضغط استلم الجائزة.'
    : claimedFriends > 0
      ? `أنجزت ${claimedFriends} — كررها مع صديق جديد.`
      : friends.length ? `مفيش ربط مؤكد بعد — المسجل ${friends.length}، أفضل تقدم ${bestFriendDays}/15.` : 'كل صديق يكملها له جائزة، بلا حد.';
  return {
    pendingCode, pendingAtMs, canCorrect,
    recordedFriends: friends.length, bestFriendDays,
    readyFriends, claimedFriends, pendingStatusAr, friendStatusAr,
  };
}
export function inviteCodeStatusAr(g: OpenGoalsState | undefined, nowMs?: number): string {
  switch (g?.inviteCodeStatus) {
    // V3.339: no producer writes 'accepted' today, and a stored
    // status alone is not proof — only a ready goal behind it may
    // promise the press. Otherwise say so instead of sending the
    // player to a claim button that pays nothing.
    case 'accepted':
      if (g?.claimed.includes('invite-code')) return 'جائزة كود الدعوة اتستلمت في حفظك — مرة واحدة بس.';
      if (g?.ready.includes('invite-code')) return 'قُبل الكود — اضغط «استلم الجائزة» بالأهداف.';
      return 'قبول مسجل — الجائزة غير جاهزة، مش تأكيد رسمي بعد.';
    case 'pending': return inviteRecordedView(g, nowMs).pendingStatusAr
      || 'الكود مسجل — مش تأكيد رسمي، لا جائزة بالكتابة.';
    case 'already': return 'الكود مستخدم في حفظك قبل كده — مرة واحدة بس.';
    case 'self': return 'ده كودك أنت — استخدم كود صديق تاني.';
    case 'late': return 'انتهت أول 10 ساعات — صندوق كود الدعوة اتقفل.';
    case 'invalid': return 'الكود مش صحيح — راجعه واكتبه زي ما وصلك.';
    case 'duplicate': return 'الكود اتسجل قبل كده — مش هيتحسب مرتين.';
    default: return '';
  }
}
export function createOpenGoalsState(): OpenGoalsState {
  return { dayKey: '', weekKey: '', monthKey: '', collectedDay: 0, collectedWeek: 0, collectedMonth: 0, loginDaysMonth: [], tradePlayersDay: [], tradePlayersMonth: [], investedGoldTotal: 0, employmentBaseline: 0, employmentTarget: 20, allianceClaimed: false, claimed: [], ready: [], dailyActions: 0, dailyKinds: [], dailyKindCounts: {}, dailyLocalTrades: 0, dailyContracts: 0, dailyInvestGold: 0, dailyEmployedBaseline: 0, receipts: [], lastGoalMs: 0, accountCreatedMs: 0, dailyGoalIds: [], inviteFriends: {} };
}
function cleanNum(v: unknown): number { return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0; }
function cleanStrs(v: unknown, cap: number): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const x of v) if (typeof x === 'string' && x && !out.includes(x)) out.push(x.slice(0, 80));
  return out.slice(-cap);
}
export function sanitizeOpenGoalsOnHydrate(raw: unknown): OpenGoalsState {
  const b = createOpenGoalsState();
  if (!raw || typeof raw !== 'object') return b;
  const r = raw as Record<string, unknown>;
  const dayKey = typeof r.dayKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.dayKey) ? r.dayKey : '';
  const monthKey = typeof r.monthKey === 'string' && /^\d{4}-\d{2}$/.test(r.monthKey) ? r.monthKey : '';
  const weekKey = typeof r.weekKey === 'string' && /^\d{4}-W\d{2}$/.test(r.weekKey) ? r.weekKey : '';
  const kindCounts: Record<string, number> = {};
  if (r.dailyKindCounts && typeof r.dailyKindCounts === 'object') {
    for (const [k, v] of Object.entries(r.dailyKindCounts as Record<string, unknown>)) {
      if (/^[A-Z_]{2,40}$/.test(k)) kindCounts[k] = Math.min(5, Math.floor(cleanNum(v)));
    }
  }
  return {
    dayKey, weekKey, monthKey,
    collectedDay: Math.min(5000, cleanNum(r.collectedDay)), collectedWeek: Math.min(20000, cleanNum(r.collectedWeek)), collectedMonth: Math.min(60000, cleanNum(r.collectedMonth)),
    // Forged/inconsistent login days (outside the stored month) never count toward the 22-day gate.
    loginDaysMonth: cleanStrs(r.loginDaysMonth, 31).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && (!monthKey || d.startsWith(monthKey))),
    tradePlayersDay: cleanStrs(r.tradePlayersDay, 1000), tradePlayersMonth: cleanStrs(r.tradePlayersMonth, 1000),
    investedGoldTotal: Math.min(100000, cleanNum(r.investedGoldTotal)), employmentBaseline: Math.floor(cleanNum(r.employmentBaseline)),
    employmentTarget: Math.max(20, Math.floor(cleanNum(r.employmentTarget)) || 20), allianceClaimed: r.allianceClaimed === true,
    claimed: cleanStrs(r.claimed, 10000).filter((c) => /^[a-z0-9-]+(:\d{4}(-\d{2}){0,2}(:W\d{2})?)?$/.test(c) || /^[a-z0-9-]+:\d{4}-W\d{2}$/.test(c) || c === 'invite-code' || /^invite-friend:[A-Za-z0-9_-]{1,80}$/.test(c)),
    // Old saves have no ready list: already-auto-claimed goals stay
    // in claimed and can never become ready again.
    ready: cleanStrs(r.ready, 10000).filter((c) => c === 'alliance' || /^[a-z0-9-]+(:\d{4}(-\d{2}){0,2}(:W\d{2})?)?$/.test(c) || /^[a-z0-9-]+:\d{4}-W\d{2}$/.test(c) || c === 'invite-code' || /^invite-friend:[A-Za-z0-9_-]{1,80}$/.test(c)),
    dailyActions: Math.min(200, Math.floor(cleanNum(r.dailyActions))), dailyKinds: cleanStrs(r.dailyKinds, 40), dailyKindCounts: kindCounts,
    dailyLocalTrades: Math.floor(cleanNum(r.dailyLocalTrades)), dailyContracts: Math.floor(cleanNum(r.dailyContracts)),
    dailyInvestGold: cleanNum(r.dailyInvestGold), dailyEmployedBaseline: Math.floor(cleanNum(r.dailyEmployedBaseline)),
    receipts: cleanStrs(r.receipts, 500), lastGoalMs: cleanNum(r.lastGoalMs),
    accountCreatedMs: cleanNum(r.accountCreatedMs),
    inviteCodeStatus: ['accepted','pending','already','self','late','invalid','duplicate'].includes(String(r.inviteCodeStatus))
      ? r.inviteCodeStatus as OpenGoalsState['inviteCodeStatus'] : undefined,
    inviteCodeRedeemedBy: typeof r.inviteCodeRedeemedBy === 'string' && INVITE_CODE_RE.test(r.inviteCodeRedeemedBy)
      ? r.inviteCodeRedeemedBy : undefined,
    inviteCodeStatusMs: cleanNum(r.inviteCodeStatusMs) || undefined,
    inviteCodePending: typeof r.inviteCodePending === 'string' && INVITE_CODE_RE.test(r.inviteCodePending)
      ? r.inviteCodePending : undefined,
    inviteCodePendingMs: cleanNum(r.inviteCodePendingMs) || undefined,
    dailyGoalIds: cleanStrs(r.dailyGoalIds, 20).filter((id) => /^[a-z0-9-]{2,30}$/.test(id)),
    inviteFriends: (() => { const out: Record<string, { loginDays: string[]; hourDays: string[] }> = {}; if (r.inviteFriends && typeof r.inviteFriends === 'object') for (const [k, v] of Object.entries(r.inviteFriends as Record<string, unknown>)) { if (!k || k.length > 80 || !v || typeof v !== 'object') continue; const f = v as Record<string, unknown>; const days = (x: unknown) => cleanStrs(x, 366).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)); out[k] = { loginDays: days(f.loginDays), hourDays: days(f.hourDays) }; } return out; })(),
  };
}
export function openGoalPeriodKeys(nowMs: number): { dayKey: string; weekKey: string; monthKey: string } {
  const d = new Date(nowMs);
  const dayKey = d.toISOString().slice(0, 10);
  const monthKey = dayKey.slice(0, 7);
  // ISO week key (UTC) — stable across devices for the same instant.
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dow = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - dow + 3);
  const firstThu = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
  const fdow = (firstThu.getUTCDay() + 6) % 7; firstThu.setUTCDate(firstThu.getUTCDate() - fdow + 3);
  const week = 1 + Math.round((t.getTime() - firstThu.getTime()) / (7 * 86400000));
  return { dayKey, monthKey, weekKey: `${t.getUTCFullYear()}-W${String(week).padStart(2, '0')}` };
}

const REWARD_LABEL: Record<OpenGoalRewardKind, (n: number) => string> = {
  // V3.1496: half-coin rewards name their parts, not «+0.5 عملة».
  coins: (n) => `+${formatCoinsAr(Math.round(n * 100))}`,
  goldPerCitizen: (n) => `+${n} ذهب لكل مواطن`,
  silverPerCitizen: (n) => `+${n} فضة لكل مواطن`,
  diamonds: (n) => `+${diamondsRewardAr(n)}`,
  goldFlat: (n) => `+${n} ذهب`,
};
/** V3.195 (احمد): daily goals are NOT fixed — a larger pool rotates
 *  every day (20 shown: login + optional hour anchored, 18 drawn
 *  across categories so effort/value stay comparable). Selection is
 *  deterministic for the day+account and stored, so reloading can
 *  never re-roll an easier set; only selected goals can claim, and
 *  progress still comes only from real observed events above. */
export interface DailyGoalDef {
  id: string; category: string; labelAr: string; target: number;
  rewards: Array<[OpenGoalRewardKind, number]>; optional?: boolean;
  progress: (s: OpenGoalsState, ctx: DailyGoalCtx) => number | null;
}
export interface DailyGoalCtx {
  employed: number; playedMin: number | null;
  worldSell?: boolean; worldBuy?: boolean; buildingsBuilt?: number;
}
const silver = (n: number): Array<[OpenGoalRewardKind, number]> => [['silverPerCitizen', n]];
const coins = (n: number): Array<[OpenGoalRewardKind, number]> => [['coins', n]];
export const DAILY_GOAL_POOL: DailyGoalDef[] = [
  { id: 'login', category: 'anchor', labelAr: 'دخول المملكة اليوم', target: 1, rewards: silver(10), progress: () => 1 },
  { id: 'play60', category: 'anchor', labelAr: 'العب ساعة اليوم', target: 60, rewards: coins(1), optional: true, progress: (_s, c) => c.playedMin },
  { id: 'play5', category: 'play', labelAr: 'لعب 5 دقائق', target: 5, rewards: coins(0.1), optional: true, progress: (_s, c) => c.playedMin },
  { id: 'play10', category: 'play', labelAr: 'لعب 10 دقائق', target: 10, rewards: coins(0.2), optional: true, progress: (_s, c) => c.playedMin },
  { id: 'play30', category: 'play', labelAr: 'لعب 30 دقيقة', target: 30, rewards: coins(0.3), optional: true, progress: (_s, c) => c.playedMin },
  { id: 'play45', category: 'play', labelAr: 'لعب 45 دقيقة', target: 45, rewards: coins(0.5), optional: true, progress: (_s, c) => c.playedMin },
  { id: 'actions5', category: 'manage', labelAr: 'اعمل 5 أفعال إدارة', target: 5, rewards: silver(10), progress: (s) => s.dailyActions },
  { id: 'actions10', category: 'manage', labelAr: 'اعمل 10 أفعال إدارة', target: 10, rewards: silver(10), progress: (s) => s.dailyActions },
  { id: 'actions20', category: 'manage', labelAr: 'اعمل 20 فعل إدارة', target: 20, rewards: silver(20), progress: (s) => s.dailyActions },
  { id: 'actions30', category: 'manage', labelAr: 'اعمل 30 فعل إدارة', target: 30, rewards: coins(0.2), progress: (s) => s.dailyActions },
  { id: 'actions50', category: 'manage', labelAr: 'اعمل 50 فعل إدارة', target: 50, rewards: coins(0.5), progress: (s) => s.dailyActions },
  { id: 'kinds3', category: 'manage', labelAr: 'اعمل 3 أنواع أفعال', target: 3, rewards: silver(10), progress: (s) => s.dailyKinds.length },
  { id: 'kinds5', category: 'manage', labelAr: 'اعمل 5 أنواع أفعال', target: 5, rewards: silver(15), progress: (s) => s.dailyKinds.length },
  { id: 'kinds7', category: 'manage', labelAr: 'اعمل 7 أنواع أفعال', target: 7, rewards: coins(0.3), progress: (s) => s.dailyKinds.length },
  { id: 'kinds10', category: 'manage', labelAr: 'اعمل 10 أنواع أفعال', target: 10, rewards: coins(0.5), progress: (s) => s.dailyKinds.length },
  { id: 'collect10', category: 'collect', labelAr: 'اجمع 10 موارد', target: 10, rewards: silver(10), progress: (s) => s.collectedDay },
  { id: 'collect25', category: 'collect', labelAr: 'اجمع 25 مورد', target: 25, rewards: silver(15), progress: (s) => s.collectedDay },
  { id: 'collect-day', category: 'collect', labelAr: 'اجمع 50 مورد', target: 50, rewards: [['coins', 0.5], ['silverPerCitizen', 25]], progress: (s) => s.collectedDay },
  { id: 'collect75', category: 'collect', labelAr: 'اجمع 75 مورد', target: 75, rewards: coins(0.7), progress: (s) => s.collectedDay },
  { id: 'collect100', category: 'collect', labelAr: 'اجمع 100 مورد', target: 100, rewards: [['coins', 0.7], ['silverPerCitizen', 25]], progress: (s) => s.collectedDay },
  { id: 'local-trade', category: 'trade', labelAr: 'تاجر في مملكتك مرة', target: 1, rewards: silver(15), progress: (s) => s.dailyLocalTrades },
  { id: 'local-trade2', category: 'trade', labelAr: 'تاجر في مملكتك مرتين', target: 2, rewards: silver(25), progress: (s) => s.dailyLocalTrades },
  { id: 'local-trade3', category: 'trade', labelAr: 'تاجر في مملكتك 3 مرات', target: 3, rewards: coins(0.3), progress: (s) => s.dailyLocalTrades },
  { id: 'local-trade5', category: 'trade', labelAr: 'تاجر في مملكتك 5 مرات', target: 5, rewards: coins(0.5), progress: (s) => s.dailyLocalTrades },
  { id: 'trade-player-day', category: 'trade', labelAr: 'تاجر مع لاعب', target: 1, rewards: coins(0.5), progress: (s) => s.tradePlayersDay.length },
  { id: 'trade-3-day', category: 'trade', labelAr: 'تاجر مع 3 لاعبين', target: 3, rewards: coins(0.5), progress: (s) => s.tradePlayersDay.length },
  { id: 'trade-5-day', category: 'trade', labelAr: 'تاجر مع 5 لاعبين', target: 5, rewards: silver(50), progress: (s) => s.tradePlayersDay.length },
  { id: 'world-sell', category: 'world', labelAr: 'بع مرة في السوق العالمي', target: 1, rewards: coins(0.3), progress: (_s, c) => c.worldSell ? 1 : 0 },
  { id: 'world-buy', category: 'world', labelAr: 'اشترِ مرة من السوق العالمي', target: 1, rewards: silver(25), progress: (_s, c) => c.worldBuy ? 1 : 0 },
  { id: 'build-day', category: 'build', labelAr: 'ابنِ أي مبنى', target: 1, rewards: silver(25), progress: (_s, c) => Math.min(1, c.buildingsBuilt ?? 0) },
  { id: 'invest50', category: 'invest', labelAr: 'استثمر 50 ذهب في شعبك', target: 50, rewards: silver(25), progress: (s) => s.dailyInvestGold },
  { id: 'invest-day', category: 'invest', labelAr: 'استثمر 100 ذهب في شعبك', target: 100, rewards: coins(0.3), progress: (s) => s.dailyInvestGold },
  { id: 'invest250', category: 'invest', labelAr: 'استثمر 250 ذهب في شعبك', target: 250, rewards: coins(0.5), progress: (s) => s.dailyInvestGold },
  { id: 'employ-plus', category: 'people', labelAr: 'شغّل مواطن جديد', target: 1, rewards: silver(25),
    progress: (s, c) => c.employed > s.dailyEmployedBaseline && s.dailyEmployedBaseline > 0 ? 1 : 0 },
  { id: 'contract-day', category: 'people', labelAr: 'اعمل عقد أو ساعد جار', target: 1, rewards: coins(0.3), progress: (s) => s.dailyContracts },
  { id: 'contract2', category: 'people', labelAr: 'عقدان أو مساعدتان', target: 2, rewards: silver(25), progress: (s) => s.dailyContracts },
  { id: 'contract3', category: 'people', labelAr: '3 عقود أو مساعدات', target: 3, rewards: coins(0.5), progress: (s) => s.dailyContracts },
];
export const DAILY_GOALS_PER_DAY = 20;
function goalHash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function dailyGoalSelection(dayKey: string, accountCreatedMs: number): string[] {
  const seed = `${dayKey}|${Math.floor(accountCreatedMs) || 0}`;
  const anchors = ['login', 'play60'];
  const rest = DAILY_GOAL_POOL.filter((d) => !anchors.includes(d.id));
  const byCategory = new Map<string, DailyGoalDef[]>();
  for (const d of rest) byCategory.set(d.category, [...(byCategory.get(d.category) ?? []), d]);
  for (const list of byCategory.values())
    list.sort((a, b) => goalHash(`${seed}|${a.id}`) - goalHash(`${seed}|${b.id}`));
  const categories = [...byCategory.keys()]
    .sort((a, b) => goalHash(`${seed}|cat|${a}`) - goalHash(`${seed}|cat|${b}`));
  const picked: string[] = [];
  while (picked.length < DAILY_GOALS_PER_DAY - anchors.length) {
    let progressed = false;
    for (const cat of categories) {
      const next = byCategory.get(cat)?.shift();
      if (next) { picked.push(next.id); progressed = true; }
      if (picked.length >= DAILY_GOALS_PER_DAY - anchors.length) break;
    }
    if (!progressed) break;
  }
  // Equal value/effort law (احمد): balance the drawn set to the
  // same total reward score every day by same-category swaps, so
  // no day is a jackpot and no day is poor — category mix (effort
  // kinds) is preserved while the total converges to the target.
  const score = (id: string) => dailyGoalRewardScore(
    DAILY_GOAL_POOL.find((d) => d.id === id)!);
  const TARGET = 700;
  let total = [...anchors, ...picked].reduce((sum, id) => sum + score(id), 0);
  for (let iter = 0; iter < 60 && Math.abs(total - TARGET) > 25; iter++) {
    let best: { out: string; into: string; total: number } | null = null;
    for (const outId of picked) {
      const outDef = DAILY_GOAL_POOL.find((d) => d.id === outId)!;
      for (const inDef of rest) {
        if (inDef.category !== outDef.category || picked.includes(inDef.id)) continue;
        const nextTotal = total - score(outId) + score(inDef.id);
        if (Math.abs(nextTotal - TARGET) < Math.abs(total - TARGET)
          && (!best || Math.abs(nextTotal - TARGET) < Math.abs(best.total - TARGET))) {
          best = { out: outId, into: inDef.id, total: nextTotal };
        }
      }
    }
    if (!best) break;
    picked[picked.indexOf(best.out)] = best.into;
    total = best.total;
  }
  return [...anchors, ...picked];
}
/** Reward score in silver-equivalents: 1 royal coin ≈ 100, 1 gold
 *  per citizen = 100 silver per citizen. Used only to balance the
 *  daily draw to equal value/effort across days. */
export function dailyGoalRewardScore(def: DailyGoalDef): number {
  return def.rewards.reduce((sum, [kind, amount]) =>
    sum + (kind === 'silverPerCitizen' ? amount : amount * 100), 0);
}
export function validDailyGoalIds(ids: string[] | undefined): boolean {
  if (!ids || ids.length !== DAILY_GOALS_PER_DAY) return false;
  const known = new Set(DAILY_GOAL_POOL.map((d) => d.id));
  return new Set(ids).size === ids.length
    && ids.includes('login') && ids.includes('play60')
    && ids.every((id) => known.has(id));
}
export function todaysDailyGoalIds(s: OpenGoalsState, dayKey: string): string[] {
  return s.dayKey === dayKey && validDailyGoalIds(s.dailyGoalIds)
    ? s.dailyGoalIds
    : dailyGoalSelection(dayKey, s.accountCreatedMs);
}

/** Employment target: at least 20, else +25% over the month-start crew. */
export function employmentGoalTarget(currentEmployed: number): number {
  return Math.max(20, Math.ceil(Math.max(0, currentEmployed) * 1.25));
}
/** Period ready ids expire unclaimed with their period (Ahmed
 *  2026-12-15): only the interested player who presses collects.
 *  Non-period ids (invest-500, alliance, invite-*) never expire. */
export function pruneExpiredReady(ready: string[], nowMs: number): string[] {
  const { dayKey: D, weekKey: W, monthKey: M } = openGoalPeriodKeys(nowMs);
  return ready.filter((id) => {
    const suffix = id.includes(':') ? id.slice(id.indexOf(':') + 1) : '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(suffix)) return suffix === D;
    if (/^\d{4}-W\d{2}$/.test(suffix)) return suffix === W;
    if (/^\d{4}-\d{2}$/.test(suffix)) return suffix === M;
    return true;
  });
}
export function recordOpenGoalEvent(prev: OpenGoalsState | undefined, ev: OpenGoalEvent, nowMs: number): { goals: OpenGoalsState; reward: OpenGoalReward } {
  const keys = openGoalPeriodKeys(nowMs);
  let g: OpenGoalsState = { ...(prev ? sanitizeOpenGoalsOnHydrate(prev) : createOpenGoalsState()) };
  // Anti-cheat clock law: goal time never runs backward. A device
  // clock moved back to an unclaimed past day claims nothing (small
  // 5-minute tolerance for timezone/clock correction jitter).
  if (g.lastGoalMs > 0 && nowMs < g.lastGoalMs - 300000) return { goals: g, reward: emptyReward() };
  const seedAccountMs = g.accountCreatedMs;
  if (!g.accountCreatedMs && g.lastGoalMs === 0 && g.claimed.length === 0 && g.loginDaysMonth.length === 0) g = { ...g, accountCreatedMs: nowMs };
  g = { ...g, lastGoalMs: Math.max(g.lastGoalMs, nowMs) };
  g = { ...g, ready: pruneExpiredReady(g.ready, nowMs) };
  if (g.dayKey !== keys.dayKey) { g = { ...g, dayKey: keys.dayKey, collectedDay: 0, tradePlayersDay: [], dailyActions: 0, dailyKinds: [], dailyKindCounts: {}, dailyLocalTrades: 0, dailyContracts: 0, dailyInvestGold: 0, dailyEmployedBaseline: Math.max(0, Math.floor(ev.employed ?? 0)), dailyGoalIds: dailyGoalSelection(keys.dayKey, seedAccountMs) }; }
  else if (!validDailyGoalIds(g.dailyGoalIds)) g = { ...g, dailyGoalIds: dailyGoalSelection(keys.dayKey, seedAccountMs) };
  if (g.weekKey !== keys.weekKey) { g = { ...g, weekKey: keys.weekKey, collectedWeek: 0 }; }
  if (g.monthKey !== keys.monthKey) {
    const base = Math.max(0, Math.floor(ev.employed ?? g.employmentBaseline ?? 0));
    g = { ...g, monthKey: keys.monthKey, collectedMonth: 0, loginDaysMonth: [], tradePlayersMonth: [], employmentBaseline: base, employmentTarget: employmentGoalTarget(base) };
  }
  if (!g.loginDaysMonth.includes(keys.dayKey)) g = { ...g, loginDaysMonth: [...g.loginDaysMonth, keys.dayKey] };
  // Anti-cheat/anti-forgery (Ahmed): player-trade, alliance and
  // explicit investment are world-layer facts — they count ONLY with
  // a unique receipt id never seen before (replay/forgery rejected).
  // Internal observed events (ticks, builds, market, approved
  // projects) carry no receipt and are derived from state diffs.
  // V3.255 invite-code validation: format, self, first-10-hours and
  // once-only are decided BEFORE the receipt is consumed, so a
  // rejected attempt explains itself and never burns the receipt.
  if (typeof ev.inviteCode === 'string') {
    // V3.364: the invite-code system ENDED (Ahmed 2026-12-16) and
    // the referral link replaced it. A typed code records nothing
    // new and never becomes ready; an already-ready reward stays
    // claimable and a claimed one stays history. Pending codes
    // from old saves were never verified and do not convert.
    ev = { ...ev, inviteCode: undefined };
    g = { ...g, inviteCodeStatusMs: nowMs };
  }
  if (ev.tradePlayerId || ev.allianceMembers || ev.helpNeighbor || ev.inviteCode || ev.inviteFriendId) {
    const rid = typeof ev.receiptId === 'string' ? ev.receiptId.slice(0, 80) : '';
    if (!rid || g.receipts.includes(rid)) {
      ev = { ...ev, tradePlayerId: undefined, allianceMembers: undefined, helpNeighbor: undefined, inviteCode: undefined, inviteFriendId: undefined };
    } else {
      g = { ...g, receipts: [...g.receipts, rid].slice(-500) };
    }
  }
  const collected = Math.min(500, cleanNum(ev.collected)); // per-tick inflow cap: cycling goods cannot farm collect
  if (collected > 0) g = { ...g, collectedDay: g.collectedDay + collected, collectedWeek: g.collectedWeek + collected, collectedMonth: g.collectedMonth + collected };
  if (ev.tradePlayerId) {
    const id = String(ev.tradePlayerId).slice(0, 80);
    if (!g.tradePlayersDay.includes(id)) g = { ...g, tradePlayersDay: [...g.tradePlayersDay, id] };
    if (!g.tradePlayersMonth.includes(id)) g = { ...g, tradePlayersMonth: [...g.tradePlayersMonth, id] };
  }
  if (cleanNum(ev.investGold) > 0) g = { ...g, investedGoldTotal: g.investedGoldTotal + cleanNum(ev.investGold), dailyInvestGold: g.dailyInvestGold + cleanNum(ev.investGold) };
  const COSMETIC = ['TICK','APPLY_MARKET_PURCHASE','COLLECT_MARKET_CLAIMS','RECORD_OPEN_GOAL_EVENT','DISMISS_TOAST','TOGGLE_MUTE','MARK_ALL_FAXES_READ','MARK_DAILY_BRIEFINGS_READ','LOG_ADVISOR_ACTION','CLEAR_PRAYER_BANNER','SET_VISUAL_PACKAGE','SET_WORLD_PROFILE','SYNC_WORLD_BOURSE','EXPIRE_TEMP_GRANTS','APPLY_CLOUD_SAVE','APPLY_GOLDEN_SAVE','NEW_GAME'];
  if (ev.actionKind && !COSMETIC.includes(ev.actionKind)) {
    const counted = g.dailyKindCounts[ev.actionKind] ?? 0;
    if (counted < 5) g = { ...g, dailyActions: Math.min(200, g.dailyActions + 1), dailyKindCounts: { ...g.dailyKindCounts, [ev.actionKind]: counted + 1 }, dailyKinds: g.dailyKinds.includes(ev.actionKind) ? g.dailyKinds : [...g.dailyKinds, ev.actionKind] };
  }
  if (ev.localTrade) g = { ...g, dailyLocalTrades: g.dailyLocalTrades + 1 };
  if (ev.contractAction || ev.helpNeighbor) g = { ...g, dailyContracts: g.dailyContracts + 1 };
  // V3.364: invite-friend progress no longer counts — the old
  // system ended. Recorded friends/ready/claimed in old saves are
  // preserved (ready stays claimable), nothing new accumulates.
  // Ahmed 2026-12-15: «استلم الجائزة» — completion NEVER pays by
  // itself. It only marks the goal ready; reward + XP land on the
  // player's press (claimOpenGoalReward), once, or expire with the
  // period unpressed. The returned reward is therefore always empty.
  const reward = emptyReward();
  const claim = (id: string, ok: boolean, _apply: () => void, _labelAr: string) => {
    if (!ok || g.claimed.includes(id) || g.ready.includes(id)) return;
    g = { ...g, ready: [...g.ready, id].slice(-10000) };
  };
  const D = keys.dayKey, W = keys.weekKey, M = keys.monthKey;
  // Ahmed calibration (2026-12-13): he exaggerated; rewards stay
  // VALUABLE but anti-inflation (wage ~12 gold/month, basket 5 gold):
  // daily gold grants are silver-scale, coins are fractional daily
  // and whole on weekly/monthly, diamonds stay rare. Ahmed exact
  // (2026-12-13): daily login + at least 1 hour play earns 1 royal
  // coin, OPTIONAL, never mandatory. Diamonds are the skin currency
  // and stay for the rare monthly/alliance/invest goals. Login itself
  // counts; 10/30-minute tiers stay optional below it.
  // >=15 OPEN daily goals (any resource/building/player/action):
  // Rotating daily set (V3.195): only today's selected goals can
  // claim — unselected pool goals earn nothing today, so there is
  // no farming the whole pool and no re-roll for an easier set.
  const dailyCtx: DailyGoalCtx = {
    employed: Math.max(0, Math.floor(ev.employed ?? 0)),
    playedMin: ev.playedMsToday === undefined ? null : Math.floor(ev.playedMsToday / 60000),
    worldSell: ev.worldSell, worldBuy: ev.worldBuy,
    buildingsBuilt: ev.buildingsBuilt,
  };
  for (const def of DAILY_GOAL_POOL) {
    if (!g.dailyGoalIds.includes(def.id)) continue;
    const progress = def.progress(g, dailyCtx);
    claim(`${def.id}:${D}`, progress !== null && progress >= def.target, () => {
      for (const [kind, amount] of def.rewards) reward[kind] += amount;
    }, `هدف يومي${def.optional ? ' اختياري' : ''}: ${def.labelAr}\n${def.rewards.map(([k, n]) => REWARD_LABEL[k](n)).join(' و')}${def.id === 'play60' ? '، غير إجباري' : ''}`);
  }
  // Weekly / monthly (calibrated targets, valuable whole coins):
  claim(`collect-week:${W}`, g.collectedWeek >= 2000, () => { reward.coins += 2; reward.goldPerCitizen += 1; }, `أسبوعي: جمع 2000 مورد — +${coinsCountAr(2)} و+1 ذهب/مواطن`);
  // Ahmed exact monthly table (2026-12-13), mixed with valuable
  // Owner law V3.409: rewards are a game grant, never a treasury
  // deduction and never deferred for an uncovered treasury.
  const login22 = g.loginDaysMonth.length >= 22;
  const login18 = g.loginDaysMonth.length >= 18;
  claim(`collect-month35:${M}`, g.collectedMonth >= 35000 && login22, () => { reward.coins += 5; reward.goldPerCitizen += 45; }, 'شهري: 35000 مورد ودخول 22 يوم — +5 عملات و+45 ذهب/مواطن');
  claim(`collect-month50:${M}`, g.collectedMonth >= 50000 && login18, () => { reward.coins += 5; reward.goldPerCitizen += 45; reward.diamonds += 2; }, `50000 مورد، 18 يوم — +5 عملات، +45 ذهب/مواطن، +${diamondsCountAr(2)}`);
  claim(`employ:${M}`, (ev.employed ?? 0) >= g.employmentTarget, () => { reward.coins += 2; reward.goldPerCitizen += 1; }, `شهري: توظيف ${citizensCountAr(g.employmentTarget)} — +${coinsCountAr(2)} و+1 ذهب/مواطن`);
  claim(`trade-250-month:${M}`, g.tradePlayersMonth.length >= 250, () => { reward.diamonds += 3; }, `هدف شهري: تجارة مع 250 لاعباً — +${diamondsCountAr(3)}`);
  if ((ev.allianceMembers ?? 0) > 3 && !g.allianceClaimed && !g.ready.includes('alliance')) {
    g = { ...g, ready: [...g.ready, 'alliance'].slice(-10000) };
  }
  claim('invest-500', g.investedGoldTotal >= 500, () => { reward.coins += 2; }, `هدف: استثمار 500 ذهب في شعبك — +${royalCoinsCountAr(2)}`);
  claim('invest-2000', g.investedGoldTotal >= 2000, () => { reward.diamonds += 1; }, `هدف: استثمار 2000 ذهب في شعبك — +${diamondsCountAr(1)}`);
  // Ahmed endless invite-friend goal (2026-12-13), exact: EVERY
  // invited friend who logs in 15 days AND completes the daily hour
  // mission on those days earns the inviter 7 diamonds + 10 gold per
  // citizen — no cap on friends, once per friend, receipt-backed
  // progress only (anti-cheat law above).
  // V3.364: no new invite-friend readiness transitions (old
  // system ended); already-ready ids above stay claimable.
  // New player code reward, exact: 3 diamonds + 300 gold + 3 royal
  // coins + 3 gold per citizen. Code box: new account only, first
  // 10 hours, then closes forever; self-invite rejected.
  // V3.264: no ready transition here. A pending local code becomes
  // ready only through a future trusted owner verification; rewards
  // already ready in old saves keep Ahmed's exact table on claim.
  return { goals: g, reward };
}
/** The press itself (Ahmed 2026-12-15): pays ONE ready goal, once.
 *  A second press, an unready id, or an expired period id pays
 *  nothing. The reward is a game grant (V3.409): no treasury
 *  deduction and no treasury-coverage gate — an empty treasury
 *  never defers the press, and it is never doubled. Reward
 *  amounts are the exact existing table. */
export function claimOpenGoalReward(
  prev: OpenGoalsState | undefined, claimId: string, nowMs: number,
): { goals: OpenGoalsState; reward: OpenGoalReward; status: 'paid' | 'not-ready' | 'already' | 'expired' } {
  const base = prev ? sanitizeOpenGoalsOnHydrate(prev) : createOpenGoalsState();
  const ready = pruneExpiredReady(base.ready, nowMs);
  const g: OpenGoalsState = { ...base, ready };
  if (claimId === 'alliance' ? g.allianceClaimed : g.claimed.includes(claimId)) {
    return { goals: g, reward: emptyReward(), status: 'already' };
  }
  if (!ready.includes(claimId)) {
    return { goals: g, reward: emptyReward(), status: base.ready.includes(claimId) ? 'expired' : 'not-ready' };
  }
  const reward = emptyReward();
  const baseId = claimId.split(':')[0];
  const daily = DAILY_GOAL_POOL.find((d) => d.id === baseId && claimId.includes(':'));
  if (daily) {
    for (const [kind, amount] of daily.rewards) reward[kind] += amount;
    // V3.865: title and reward separate short lines — joined
    // collect goals reached 12 words (احمد law 2026-12-17).
    reward.labelsAr.push(`هدف يومي${daily.optional ? ' اختياري' : ''}: ${daily.labelAr}\n${daily.rewards.map(([k, n]) => REWARD_LABEL[k](n)).join(' و')}${daily.id === 'play60' ? '، غير إجباري' : ''}`);
  } else if (baseId === 'collect-week') {
    reward.coins += 2; reward.goldPerCitizen += 1;
    reward.labelsAr.push(`أسبوعي: جمع 2000 مورد — +${coinsCountAr(2)} و+1 ذهب/مواطن`);
  } else if (baseId === 'collect-month35') {
    reward.coins += 5; reward.goldPerCitizen += 45;
    reward.labelsAr.push('شهري: 35000 مورد ودخول 22 يوم — +5 عملات و+45 ذهب/مواطن');
  } else if (baseId === 'collect-month50') {
    reward.coins += 5; reward.goldPerCitizen += 45; reward.diamonds += 2;
    reward.labelsAr.push(`50000 مورد، 18 يوم — +5 عملات، +45 ذهب/مواطن، +${diamondsCountAr(2)}`);
  } else if (baseId === 'employ') {
    reward.coins += 2; reward.goldPerCitizen += 1;
    reward.labelsAr.push(`شهري: توظيف ${citizensCountAr(g.employmentTarget)} — +${coinsCountAr(2)} و+1 ذهب/مواطن`);
  } else if (baseId === 'trade-250-month') {
    reward.diamonds += 3;
    reward.labelsAr.push(`هدف شهري: تجارة مع 250 لاعباً — +${diamondsCountAr(3)}`);
  } else if (claimId === 'invest-500') {
    reward.coins += 2;
    reward.labelsAr.push(`هدف: استثمار 500 ذهب في شعبك — +${royalCoinsCountAr(2)}`);
  } else if (claimId === 'invest-2000') {
    reward.diamonds += 1;
    reward.labelsAr.push(`هدف: استثمار 2000 ذهب في شعبك — +${diamondsCountAr(1)}`);
  } else if (claimId === 'alliance') {
    reward.diamonds += 3;
    reward.labelsAr.push(`مرة واحدة: تحالف أكثر من 3 عند تأكيده — +${diamondsCountAr(3)}`);
  } else if (baseId === 'invite-friend') {
    reward.diamonds += 7; reward.goldPerCitizen += 10;
    reward.labelsAr.push(`صديق: 15 يوم دخول وساعة يومية — +${diamondsCountAr(7)} و+10 ذهب/مواطن`);
  } else if (claimId === 'invite-code') {
    reward.diamonds += 3; reward.goldFlat += 300; reward.coins += 3; reward.goldPerCitizen += 3;
    reward.labelsAr.push(`كود صديق: +${diamondsCountAr(3)} و+300 ذهب و+3 عملات و+3 ذهب/مواطن`);
  } else {
    return { goals: g, reward: emptyReward(), status: 'not-ready' };
  }
  const goals: OpenGoalsState = {
    ...g,
    ready: ready.filter((id) => id !== claimId),
    claimed: claimId === 'alliance' ? g.claimed : [...g.claimed, claimId].slice(-10000),
    allianceClaimed: claimId === 'alliance' ? true : g.allianceClaimed,
  };
  return { goals, reward, status: 'paid' };
}
export function openGoalLines(g: OpenGoalsState | undefined, employed: number): string[] {
  const s = g ? sanitizeOpenGoalsOnHydrate(g) : createOpenGoalsState();
  return [
    '20 هدفًا كل يوم من مجموعة أكبر.',
    'نفس القيمة والجهد تقريبًا.',
    'أي مورد ومبنى ولاعب ينفع.',
    'ساعة اللعب اختيارية دائمًا.',
    'يومي: دخول المملكة.',
    `لعب ${minutesCountAr(10)} من ${minutesCountAr(30)} اختياري.`,
    'دخول وساعة: عملة عند الاستلام.',
    `أفعال إدارة: ${actionsCountAr(s.dailyActions)} · أنواع: ${typesCountAr(s.dailyKinds.length)} من ${typesCountAr(5)}.`,
    `اجمع موارد: ${resourcesCountAr(Math.floor(s.collectedDay))} من ${resourcesCountAr(50)}.`,
    `تجارة بمملكتك ولاعبين: ${playersCountAr(s.tradePlayersDay.length)} من ${playersCountAr(5)}.`,
    'بيع/شراء عالمي · ابنِ مبنى.',
    'استثمر 100 ذهب · شغّل مواطن.',
    'عقد أو مساعدة.',
    'الجوائز فضة وأجزاء عملة ملكية.',
    `أسبوعي: اجمع ${resourcesCountAr(2000)}: جمعت ${resourcesCountAr(Math.floor(s.collectedWeek))}.`,
    'الجائزة: عملتان و1 ذهب/مواطن.',
    `شهري: اجمع ${resourcesCountAr(35000)}: جمعت ${resourcesCountAr(Math.floor(s.collectedMonth))}.`,
    `وادخل ${daysCountAr(22)}: دخلت ${daysCountAr(s.loginDaysMonth.length)}.`,
    'الجائزة: 5 عملات و45 ذهبًا/مواطن.',
    `أو ${resourcesCountAr(50000)} ودخول ${daysCountAr(18)}: دخلت ${daysCountAr(s.loginDaysMonth.length)}.`,
    `الجائزة: 5 عملات و45 ذهبًا/مواطن و${diamondsCountAr(2)}.`,
    `شغّل ${citizensCountAr(s.employmentTarget)}: شغال ${citizensCountAr(employed)}.`,
    'الجائزة: عملتان و1 ذهب/مواطن.',
    `تجارة شهرية: ${playersCountAr(s.tradePlayersMonth.length)} من ${playersCountAr(250)}.`,
    `جائزة التجارة: ${diamondsCountAr(3)}.`,
    'تفاصيل الدعوة موجودة في الإعدادات.',
    'الإكمال لوحده مش بيصرف.',
    'اضغط «استلم الجائزة» بنفسك.',
    'منحة الهدف مش بتتخصم من الخزينة.',
    'تسجيل الدخول والساعة على جهازك بس.',
    'مش تأكيد رسمي لحضورك أو تفاعلك.',
    ...(s.inviteCodePending
      ? [`الكود القديم «${s.inviteCodePending}» انتهى.`,
         'انتهى من غير تأكيد، مفيش جائزة.']
      : []),
    'الماس رصيد منحة مسجّل.',
    'مش عملة قابلة للصرف دلوقتي.',
    // V3.1851: invest progress names gold on both sides
    // («2 ذهب من 500 ذهب»), never a bare ratio.
    `استثمر في شعبك: ${formatGoldAmountAr(Math.floor(s.investedGoldTotal))} من ${formatGoldAmountAr(500)}.`,
    'استثمار 500 ذهب يجهّز عملتين، و2000 ذهب يجهّز ماسة.',
    `تحالف أكثر من 3: ${diamondsCountAr(3)} عند تأكيده.`,
    s.allianceClaimed ? 'التحالف: تم.' : 'السفارات لوحدها مش تحالف جماعي.',
    ...(s.allianceClaimed ? [] : ['التحالف الجماعي لسه مش متاح.']),
  ];
}

/** V3.311: one honest monthly-rewards view — condition, progress
 *  source and claim, exactly as the engine runs them. The 50000
 *  and trade-250 goals sit in the challenge tab but are monthly
 *  period goals (they reset and expire with the month); the
 *  invest-500/2000 goals shown with them are lifetime cumulative
 *  and never reset. A stale stored month counts as zero progress
 *  here and on the cards, never as last month's numbers. */
export interface MonthlyRewardsView {
  monthKey: string;
  collectedMonth: number; loginDays: number;
  employed: number; employmentTarget: number;
  tradePlayers: number; investedGoldTotal: number;
  readyMonthly: number; claimedMonthly: number;
  linesAr: string[];
}
export function monthlyRewardsView(
  g: OpenGoalsState | undefined, employed: number, nowMs: number,
): MonthlyRewardsView {
  const s = g ? sanitizeOpenGoalsOnHydrate(g) : createOpenGoalsState();
  const { monthKey: M } = openGoalPeriodKeys(nowMs);
  const current = s.monthKey === M;
  const collectedMonth = current ? Math.floor(s.collectedMonth) : 0;
  const loginDays = current ? s.loginDaysMonth.length : 0;
  const tradePlayers = current ? s.tradePlayersMonth.length : 0;
  const emp = Math.max(0, Math.floor(employed));
  const employmentTarget = current
    ? s.employmentTarget : employmentGoalTarget(emp);
  const monthlyIds = [
    `collect-month35:${M}`, `collect-month50:${M}`,
    `employ:${M}`, `trade-250-month:${M}`,
  ];
  const readyMonthly = monthlyIds.filter(
    (id) => pruneExpiredReady(s.ready, nowMs).includes(id)).length;
  const claimedMonthly = monthlyIds.filter(
    (id) => s.claimed.includes(id)).length;
  const linesAr = [
    `شهر ${M}: جمعت ${resourcesCountAr(collectedMonth)} من ${resourcesCountAr(35000)}.`,
    `دخلت ${daysCountAr(loginDays)} من ${daysCountAr(22)}.`,
    'الجائزة: 5 عملات و45 ذهبًا/مواطن.',
    `أو ${resourcesCountAr(50000)} ودخول ${daysCountAr(18)}.`,
    `الجائزة: 5 عملات و45 ذهبًا/مواطن و${diamondsCountAr(2)}.`,
    'الهدفان منفصلان، كلٌّ لوحده.',
    `هدف ${resourcesCountAr(50000)} في الشهرية.`,
    'وبيتصفّر مع الشهر الجديد.',
    'الجمع من مخزن المملكة فعلًا.',
    'أي مورد ينفع للجمع.',
    'الحد 500 مورد في المرة.',
    'تدوير البضاعة ما يصنعش تقدم.',
    'أيام الدخول أيام حقيقية مختلفة.',
    'مش ساعات لعب متراكمة.',
    'تسجيل أيام الدخول على جهازك بس.',
    'مش تأكيد رسمي لحضورك.',
    `التوظيف: شغال ${citizensCountAr(emp)} من ${citizensObjectCountAr(employmentTarget)}.`,
    'في أماكن عمل حقيقية.',
    'الجائزة: عملتان و1 ذهب/مواطن.',
    'الهدف يتحدد أول الشهر.',
    '20 على الأقل، أو +ربع الشغالين.',
    `تجارة شهرية: ${playersCountAr(tradePlayers)} من ${playersCountAr(250)}.`,
    'في الشهرية، وتتصفّر آخر الشهر.',
    'حسابات بائعين مختلفة بسوق اللاعبين.',
    'لازم إيصال شراء فعلي.',
    'مش أسماء معروضة ولا بيع منك.',
    `جائزتها ${diamondsRewardAr(3)}.`,
    'تقدم الشهر الحالي بالأسماء يكمل.',
    'من الشهر الجديد العدّ بالحسابات.',
    `استثمر في شعبك: ${formatGoldAmountAr(Math.floor(s.investedGoldTotal))} من ${formatGoldAmountAr(500)}.`,
    'استثمار 500 ذهب عملتان، و2000 ذهب ماسة عند الاستلام.',
    'مجموع تراكمي من مشروعات وافقت عليها.',
    'مش بيتصفّر كل شهر.',
    'المسجل مستلم في حفظك مرة بس.',
    'الإكمال لوحده مش بيصرف.',
    'اضغط «استلم الجائزة» بنفسك.',
    'كل هدف شهري مرة بالشهر.',
    'ذهب المواطن على سكان الاستلام.',
    'وبيوصلهم فعلًا بعد الضغط.',
    'العملات منحة باحتياطيها.',
    'الماس رصيد مش قابل للصرف.',
    'الخبرة عند ضغط الاستلام بس.',
    'المنحة مش بتتخصم من الخزينة.',
    'غير المستلم يضيع بنهاية الشهر.',
    'والتقدم بيتصفّر للجديد.',
    'الاستثمار التراكمي ما بيضيعش.',
  ];
  if (readyMonthly > 0) {
    linesAr.push(`جاهز دلوقتي: ${monthlyPrizesCountAr(readyMonthly)}.`);
    linesAr.push('اضغط «استلم الجائزة» قبل نهاية الشهر.');
  }
  if (claimedMonthly > 0) {
    linesAr.push(`استلمت ${monthlyPrizesCountAr(claimedMonthly)} من جوائز الشهر.`);
    linesAr.push('المسجلة في حفظك مش هتتكرر بالشهر.');
  }
  return {
    monthKey: M, collectedMonth, loginDays, employed: emp,
    employmentTarget, tradePlayers,
    investedGoldTotal: Math.floor(s.investedGoldTotal),
    readyMonthly, claimedMonthly, linesAr,
  };
}

/** V3.312: one honest login / hour view — day, optional hour and
 *  claim, exactly as the engine runs them. The login goal readies
 *  when a live session is recorded on the goal day (not from account
 *  sign-in alone) and needs no hour; the hour goal is optional and
 *  counts recorded real play minutes only. The goal day is one
 *  unified day for every player, while the play-minute counter
 *  resets with the device day — around midnight the two can differ,
 *  and the player is told so instead of left to guess. */
export interface LoginDayHourView {
  dayKey: string;
  recordedToday: boolean;
  loginReady: boolean; loginClaimed: boolean;
  playedMin: number; remainingMin: number;
  hourReady: boolean; hourClaimed: boolean;
  linesAr: string[];
}
export function loginDayHourView(
  g: OpenGoalsState | undefined, playedMsToday: number, nowMs: number,
): LoginDayHourView {
  const s = g ? sanitizeOpenGoalsOnHydrate(g) : createOpenGoalsState();
  const { dayKey: D } = openGoalPeriodKeys(nowMs);
  const loginDef = DAILY_GOAL_POOL.find((d) => d.id === 'login')!;
  const hourDef = DAILY_GOAL_POOL.find((d) => d.id === 'play60')!;
  const ready = pruneExpiredReady(s.ready, nowMs);
  const recordedToday = s.dayKey === D && s.loginDaysMonth.includes(D);
  const loginReady = ready.includes(`login:${D}`);
  const loginClaimed = s.claimed.includes(`login:${D}`);
  const hourReady = ready.includes(`play60:${D}`);
  const hourClaimed = s.claimed.includes(`play60:${D}`);
  const playedMin = Math.floor(Math.max(0, playedMsToday) / 60000);
  const remainingMin = Math.max(0, hourDef.target - playedMin);
  const rewardAr = (def: DailyGoalDef) =>
    def.rewards.map(([k, n]) => REWARD_LABEL[k](n)).join(' و');
  const linesAr = [
    `يوم الجائزة ${D}.`,
    `«دخول المملكة اليوم» = ${rewardAr(loginDef)}.`,
    'هدف لوحده، مش محتاج ساعة.',
    'يجهز بلعب حي مسجل.',
    'التسجيل على جهازك بس.',
    'مش تأكيد رسمي لحضورك.',
    'مش بمجرد تسجيل حسابك.',
    '«العب ساعة اليوم» اختياري تمامًا.',
    `لعبت ${minutesObjectCountAr(playedMin)} من ${minutesCountAr(hourDef.target)}.`,
    remainingMin > 0 ? `باقي ${minutesCountAr(remainingMin)}.` : 'الساعة اكتملت.',
    `جائزة الساعة = ${rewardAr(hourDef)}.`,
    'الدخول وحده ما يجيبش العملة.',
    'عدم إكمال الساعة ما يوقفش الدخول.',
    'الدقائق واللعبة شغالة بس.',
    'مش تأكيد إنك بتتفاعل بنفسك.',
    'سرعة الزمن ما بتسرّعهاش.',
    'الإغلاق والغياب ما يضيفش دقائق.',
    'وقت برّه اللعبة ما يتحسبش.',
    'يوم الجائزة موحد لكل اللاعبين.',
    'مش لازم يبدأ بنص ليلك.',
    'عداد الدقائق بيتصفّر بيوم جهازك.',
    'حوالين نص الليل ممكن يختلفا.',
    'الإكمال لوحده مش بيصرف.',
    'اضغط «استلم الجائزة» بنفسك.',
    'المسجل مستلم في حفظك بيومه بس.',
    'فضة الدخول على سكان الاستلام.',
    'وبتوصلهم فعلًا بعد الضغط.',
    'عملة الساعة منحة مسجلة برصيدك.',
    'صرفها بالبناء مقفول قبل المستوى ٢.',
    `خبرة الدخول ${xpForClaimedGoal('login')} · الساعة ${xpForClaimedGoal('play60')}.`,
    'الخبرة عند ضغط الاستلام بس.',
    'المنحة مش بتتخصم من الخزينة.',
    'غير المستلم يضيع بنهاية اليوم.',
    'دقائق اليوم ما بتترحلش لبكره.',
  ];
  if (loginReady || hourReady) {
    linesAr.push(`جاهز دلوقتي: ${loginReady && hourReady ? 'جائزتان' : 'جائزة واحدة'}.`);
    linesAr.push('اضغط «استلم الجائزة» قبل نهاية اليوم.');
  }
  if (loginClaimed || hourClaimed) {
    linesAr.push(`استلمت ${loginClaimed && hourClaimed ? 'جائزتي الدخول والساعة' : loginClaimed ? 'جائزة الدخول' : 'جائزة الساعة'} النهاردة.`);
    linesAr.push('المسجلة في حفظك مش هتتكرر باليوم.');
  }
  return {
    dayKey: D, recordedToday, loginReady, loginClaimed,
    playedMin, remainingMin, hourReady, hourClaimed, linesAr,
  };
}

/** V3.321: one honest claim view — press, funding and spend,
 *  exactly as the engine runs them. Completion only readies a
 *  reward; the press pays ONE goal once, funded all-or-nothing
 *  from the treasury (per-citizen grants at the citizen count of
 *  the claim moment, coin reserve at the current coin price, flat
 *  gold in full), and an uncovered press deducts nothing and
 *  leaves the goal ready for a later retry — but period goals
 *  still expire with their period. Diamonds cost the treasury
 *  nothing because they are a recorded grant balance, not spend.
 *  Personal-goal claim pays XP only; main-objective claim is a
 *  People's Palace grant to the treasury, a separate source. */
export interface ClaimPressFundingSpendView {
  readyNow: number; readyPeriod: number; readyNonPeriod: number;
  claimedTotal: number; citizens: number;
  treasurySilver: number; coinPriceSilver: number;
  personalReady: boolean; objectiveReady: number;
  linesAr: string[];
}
export function claimPressFundingSpendView(
  g: OpenGoalsState | undefined,
  citizens: number,
  treasurySilverTotal: number,
  coinPriceSilver: number,
  personalReady: boolean,
  objectiveReady: number,
  nowMs: number,
): ClaimPressFundingSpendView {
  const s = g ? sanitizeOpenGoalsOnHydrate(g) : createOpenGoalsState();
  const ready = pruneExpiredReady(s.ready, nowMs);
  const isPeriod = (id: string) => /:\d{4}(-\d{2}){1,2}$|:\d{4}-W\d{2}$/.test(id);
  const readyPeriod = ready.filter(isPeriod).length;
  const readyNonPeriod = ready.length - readyPeriod;
  const pop = Math.max(0, Math.floor(citizens));
  const treasurySilver = Math.max(0, Math.floor(treasurySilverTotal));
  const price = Math.max(0, Math.floor(coinPriceSilver));
  const objReady = Math.max(0, Math.floor(objectiveReady));
  const linesAr = [
    'إكمال الهدف لوحده مش بيصرف.',
    'الجائزة تجهز، واضغط «استلم الجائزة».',
    'كل ضغطة تستلم هدفًا واحدًا.',
    'الزر يقفل «جاري الاستلام…» فورًا.',
    'ضغطة سريعة تانية ما تصرفش مرتين من حفظك.',
    'المسجل مستلم في حفظك ما يتصرفش تاني.',
    'سجل الاستلام في حفظك على جهازك.',
    'مش تأكيد رسمي ضد التلاعب.',
    `جاهز دلوقتي: ${prizesCountAr(ready.length)}.`,
    `من فترة جارية: ${prizesCountAr(readyPeriod)}.`,
    `من غير فترة: ${prizesCountAr(readyNonPeriod)}.`,
    `استلمت قبل كده: ${prizesCountAr(s.claimed.length)}.`,
    'تمويل الجائزة منحة من اللعبة.',
    'من غير خصم من الخزينة.',
    `ذهب المواطن على سكان الاستلام (${citizensCountAr(pop)}).`,
    'وبيوصله فعلًا بعد الضغط.',
    // V3.1586: coin price lives at 8–12 gold; name gold and silver,
    // never a raw silver count hiding the gold part.
    `عملات الملك باحتياطيها (${formatSilverAr(price)}).`,
    'من غير خصم من خزانتك.',
    'الذهب الثابت منحة تدخل الخزينة.',
    'قيمة المنحة مكتوبة على البطاقة.',
    'وبتوصل في رسالة بعد الاستلام.',
    'الاستلام مش واقف على الخزينة.',
    'جائزة الفترة تضيع بنهايتها.',
    'بلا فترة: الاستثمار والدعوة يبقيان.',
    'ذهب وفضة المواطنين لثروتهم فعلًا.',
    'عملات الملك تُسجل باحتياطيها.',
    'صرفها بالبناء لحد نص التكلفة.',
    'ومقفول قبل المستوى ٢.',
    'الماس رصيد منحة مسجّل.',
    'مش قابل للصرف دلوقتي.',
    'الخبرة تقدم مستوى بس.',
    'ما بتخلقش ذهبًا ولا موارد.',
    `هدفك الشخصي${personalReady ? ' جاهز دلوقتي.' : ':'}`,
    'جائزته خبرة بس، بلا خصم.',
    'ومش بيضيع بالتأجيل.',
    ...(objReady > 0 ? [`أهداف رئيسية جاهزة: ${goalsCountAr(objReady)}.`] : []),
    'جائزتها منحة قصر الشعب للخزينة.',
    'مصدر مختلف عن جوائز الأهداف.',
    'قصر مش مكفي: تبقى قابلة للاستلام.',
    'من غير صرف جزئي أبدًا.',
  ];
  return {
    readyNow: ready.length, readyPeriod, readyNonPeriod,
    claimedTotal: s.claimed.length, citizens: pop,
    treasurySilver, coinPriceSilver: price,
    personalReady, objectiveReady: objReady, linesAr,
  };
}

/** Grant value of a goal reward in silver (citizen grants + coin
 *  reserve at price). Owner law V3.409: this is a game grant —
 *  the treasury is never charged it. */
export function openGoalRewardGrantSilver(
  reward: Pick<OpenGoalReward, 'coins' | 'goldPerCitizen' | 'silverPerCitizen' | 'goldFlat'>,
  citizens: number, coinPriceSilver: number,
): number {
  const perCitizenGold = reward.goldPerCitizen + reward.silverPerCitizen / 100;
  const coinCents = Math.round(reward.coins * 100);
  const coinReserveSilver = coinCents > 0 ? Math.ceil(coinCents * coinPriceSilver / 100) : 0;
  return Math.round(perCitizenGold * 100) * Math.max(0, citizens)
    + coinReserveSilver;
}
/** Treasury cost of a goal reward: zero, always (grant law).
 *  Kept as the single answer every surface must use so no card
 *  can revive the treasury-funded model. */
export function openGoalRewardCostSilver(
  _reward: Pick<OpenGoalReward, 'coins' | 'goldPerCitizen' | 'silverPerCitizen' | 'goldFlat'>,
  _citizens: number, _coinPriceSilver: number,
): number {
  return 0;
}
/** Player-facing grant amount text. */
export function goalRewardCostAr(costSilver: number): string {
  const silver = Math.max(0, Math.round(costSilver));
  const gold = Math.floor(silver / 100);
  const rest = silver % 100;
  if (gold > 0 && rest > 0) return `${gold} ذهب و${rest} فضة`;
  if (gold > 0) return `${gold} ذهب`;
  return `${rest} فضة`;
}
/** V3.195 (احمد): every mission gets a FULL progress bar and a
 *  clear reward UI. Pure view over real recorded progress/rewards:
 *  percent + remaining + each requirement bar (compound monthly /
 *  invite goals show every gate), structured reward chips, and
 *  real played minutes only when the caller passes the recorded
 *  play clock (never invented). No new rewards or state. */
export type OpenGoalPeriod = 'daily' | 'weekly' | 'monthly' | 'challenge';
export interface OpenGoalRewardChip {
  kind: OpenGoalRewardKind; amount: number; labelAr: string;
}
export interface OpenGoalRequirement {
  labelAr: string; progress: number; target: number;
  percent: number; remaining: number;
}
export interface OpenGoalCard {
  id: string; period: OpenGoalPeriod; labelAr: string;
  /** V3.356: the goal's true nature on its own card — period
   *  goals reset/expire, lifetime cumulative never does, social
   *  goals wait for trusted verification. The challenge tab mixes
   *  all three and the monthly tab holds a cumulative goal, so
   *  the tab name alone misleads. */
  natureAr: string;
  progress: number | null; target: number; rewardAr: string;
  claimed: boolean; optional?: boolean;
  /** Completed, waiting for the player's press (Ahmed 2026-12-15). */
  ready: boolean;
  /** Exact claim ids the «استلم الجائزة» button may press. */
  claimIds: string[];
  /** 0..100, bottleneck of all requirements; null only when the
   *  real progress source was not supplied (play clock). */
  percent: number | null;
  remaining: number | null;
  statusAr: string;
  rewards: OpenGoalRewardChip[];
  requirements: OpenGoalRequirement[];
}
/** V3.1264: one truth for the goals filter and the claim-all
 *  counter. «مكتمل» is ready OR claimed (a ready goal is finished,
 *  only its press is missing); «محتاج استلام» is ready and not yet
 *  claimed; «اللي لسه» is neither. Claim-all (V3.1260) gathers
 *  every period plus level objectives and the personal goal, so
 *  its count is wider than any single tab's filter — the button
 *  label declares that scope instead of implying the open tab. */
export type GoalCardFilter = 'all' | 'done' | 'pending' | 'ready';
export function goalCardMatchesFilter(
  c: { ready: boolean; claimed: boolean }, filter: GoalCardFilter,
): boolean {
  return filter === 'all' ? true
    : filter === 'done' ? (c.ready || c.claimed)
    : filter === 'ready' ? (c.ready && !c.claimed)
    : (!c.ready && !c.claimed);
}
/** V3.2787: level objectives obey the same filter law as
 *  goal cards. A completed objective whose reward still
 *  waits is ready; completed with no waiting reward is
 *  claimed; anything else is pending. Without this the
 *  level section sat fixed outside the filter, so
 *  «مكتمل» and «محتاج استلام» looked identical. */
export function objectiveMatchesGoalFilter(
  o: { completed: boolean; rewardReady?: boolean },
  filter: GoalCardFilter,
): boolean {
  const ready = o.completed && o.rewardReady === true;
  const claimed = o.completed && !ready;
  return goalCardMatchesFilter({ ready, claimed }, filter);
}
/** V3.2788: the personal goal obeys the same filter law.
 *  No chosen goal (fresh choices) or a chosen unfinished
 *  goal is pending; a chosen goal whose claim waits is
 *  done and ready, never pending. After the claim press
 *  the chosen goal clears, so there is no claimed state
 *  to show — fresh choices are pending again. */
export function personalGoalMatchesGoalFilter(
  pg: { chosen?: unknown; readyClaim?: boolean } | null | undefined,
  filter: GoalCardFilter,
): boolean {
  const ready = Boolean(pg?.chosen) && pg?.readyClaim === true;
  return goalCardMatchesFilter({ ready, claimed: false }, filter);
}
/** Exact claim ids one claim-all press dispatches, each once. */
export function readyClaimIdsFromCards(cards: OpenGoalCard[]): string[] {
  return [...new Set(cards
    .filter((c) => c.ready && !c.claimed)
    .flatMap((c) => c.claimIds))];
}
export function claimAllReadyCount(
  cards: OpenGoalCard[], readyObjectives: number, personalReady: boolean,
): number {
  return readyClaimIdsFromCards(cards).length
    + Math.max(0, Math.floor(readyObjectives) || 0)
    + (personalReady ? 1 : 0);
}

// V3.1284: visible breakdown so claim-all number never hides
// ready rewards outside the open tab (11 vs counters 7).
export function claimAllBreakdownAr(
  cards: OpenGoalCard[], readyObjectives: number, personalReady: boolean,
): string {
  const names: Record<string, string> = {
    daily: 'يومي', weekly: 'أسبوعي', monthly: 'شهري', challenge: 'تحدي',
  };
  const parts: string[] = [];
  for (const period of ['daily', 'weekly', 'monthly', 'challenge']) {
    const n = readyClaimIdsFromCards(cards.filter((c) => c.period === period)).length;
    if (n > 0) parts.push(`${names[period]} ${n}`);
  }
  const obj = Math.max(0, Math.floor(readyObjectives) || 0);
  if (obj > 0) parts.push(`مستوى ${obj}`);
  if (personalReady) parts.push('شخصي 1');
  // V3.1684: counts name their unit («أهداف جاهزة») instead of
  // bare numbers; at most three sources per rendered line so
  // every line stays under 12 words.
  if (parts.length === 0) return '';
  const lines: string[] = [];
  for (let i = 0; i < parts.length; i += 3) {
    lines.push(parts.slice(i, i + 3).join(' · '));
  }
  lines[0] = `أهداف جاهزة: ${lines[0]}`;
  return lines.join('\n');
}

const pct = (progress: number, target: number) =>
  Math.max(0, Math.min(100, Math.floor((progress / Math.max(1, target)) * 100)));
const req = (labelAr: string, progress: number, target: number): OpenGoalRequirement => {
  const p = Math.min(Math.max(0, Math.floor(progress)), target);
  return { labelAr, progress: p, target, percent: pct(p, target), remaining: Math.max(0, target - p) };
};
export function openGoalCards(
  g: OpenGoalsState | undefined, employed: number, nowMs: number,
  playedMsToday?: number
): OpenGoalCard[] {
  const s = g ? sanitizeOpenGoalsOnHydrate(g) : createOpenGoalsState();
  const { dayKey: D, weekKey: W, monthKey: M } = openGoalPeriodKeys(nowMs);
  const has = (id: string) => s.claimed.includes(id);
  const playedMin = playedMsToday === undefined
    ? null : Math.floor(Math.max(0, playedMsToday) / 60000);
  const PERIOD_NATURE: Record<OpenGoalPeriod, string> = {
    daily: 'يومي — بيتصفّر ويضيع آخر اليوم لو ما استلمتوش',
    weekly: 'أسبوعي — بيتصفّر ويضيع آخر الأسبوع لو ما استلمتوش',
    monthly: 'شهري — بيتصفّر ويضيع آخر الشهر لو ما استلمتوش',
    challenge: 'تحدي — طبيعته مكتوبة على البطاقة',
  };
  const card = (
    id: string, period: OpenGoalPeriod, labelAr: string,
    progress: number | null, target: number,
    rewards: Array<[OpenGoalRewardKind, number]>,
    optional = false,
    extraRequirements: OpenGoalRequirement[] = [],
    progressLabelAr = 'التقدم',
    natureAr = PERIOD_NATURE[period]
  ): OpenGoalCard => {
    const claimed = has(id);
    const ready = !claimed && pruneExpiredReady(s.ready, nowMs).includes(id);
    const shown = claimed || ready ? target
      : progress === null ? null : Math.min(Math.floor(progress), target);
    const requirements = shown === null ? []
      : [req(progressLabelAr, shown, target), ...extraRequirements];
    const percent = claimed || ready ? 100
      : requirements.length ? Math.min(...requirements.map((r) => r.percent)) : null;
    const remaining = shown === null ? null : Math.max(0, target - shown);
    const chips = rewards.map(([kind, amount]) => ({
      kind, amount, labelAr: REWARD_LABEL[kind](amount),
    }));
    return {
      id, period, labelAr, natureAr, progress: shown, target,
      rewardAr: chips.map((c) => c.labelAr).join(' و'),
      claimed, optional, percent, remaining,
      ready, claimIds: ready ? [id] : [],
      statusAr: claimed ? 'مسجلة مستلمة في حفظك ✓'
        : ready ? 'اكتمل. اضغط استلم الجائزة.'
        : percent === null ? 'اختياري. يبدأ مع لعبك اليوم.'
        // V3.1075: 100% progress without a ready entry has no
        // claim button behind it — never promise the press.
        : percent >= 100 ? 'اكتمل التقدم — الجائزة لسه مش جاهزة.'
        : (() => { const left = requirements.find((r) => r.remaining > 0);
            return left ? `لسه باقي ${left.remaining.toLocaleString('en-US')} — ${left.labelAr}` : 'لسه ما اكتملش.'; })(),
      rewards: chips, requirements,
    };
  };
  const inviteDone = Object.keys(s.inviteFriends).filter((fid) =>
    has(`invite-friend:${fid}`)).length;
  const inviteBest = Math.max(0, ...Object.values(s.inviteFriends).map((f) =>
    Math.min(f.loginDays.length, f.hourDays.filter((d) => f.loginDays.includes(d)).length)));
  // V3.339: the friend card shows both gates of the best recorded
  // friend (login days AND hour days among them), not one merged
  // bar that hides which gate is behind. Recorded, not proven.
  const inviteBestFriend = Object.values(s.inviteFriends).reduce(
    (best, f) => {
      const hourLogin = f.hourDays.filter((d) => f.loginDays.includes(d)).length;
      return Math.min(f.loginDays.length, hourLogin)
        > Math.min(best.loginDays, best.hourLoginDays)
        ? { loginDays: f.loginDays.length, hourLoginDays: hourLogin }
        : best;
    },
    { loginDays: 0, hourLoginDays: 0 });
  // V3.311: a stale stored month is last month's progress — the
  // monthly cards show the new month at zero, never a completed
  // bar with no claim button behind it.
  const monthCurrent = s.monthKey === M;
  const monthCollected = monthCurrent ? s.collectedMonth : 0;
  const monthLoginDays = monthCurrent ? s.loginDaysMonth.length : 0;
  const monthTradePlayers = monthCurrent ? s.tradePlayersMonth.length : 0;
  const monthEmploymentTarget = monthCurrent
    ? s.employmentTarget : employmentGoalTarget(employed);
  const loginReq = (days: number) =>
    req(`أيام الدخول هذا الشهر`, monthLoginDays, days);
  const selectedDaily = todaysDailyGoalIds(s, D);
  // V3.356: a stale stored day/week is last period's progress —
  // the daily/weekly cards show the new period at zero, never a
  // completed bar with no claim button behind it (the same class
  // V3.311 fixed for the month; the engine resets on its next
  // event, the card must not promise before that).
  const dayState = s.dayKey === D ? s : {
    ...s, collectedDay: 0, tradePlayersDay: [], dailyActions: 0,
    dailyKinds: [], dailyKindCounts: {}, dailyLocalTrades: 0,
    dailyContracts: 0, dailyInvestGold: 0, dailyEmployedBaseline: 0,
  };
  const weekCollected = s.weekKey === W ? s.collectedWeek : 0;
  const dailyCards = DAILY_GOAL_POOL
    .filter((def) => selectedDaily.includes(def.id))
    .sort((a, b) => selectedDaily.indexOf(a.id) - selectedDaily.indexOf(b.id))
    .map((def) => card(
      `${def.id}:${D}`, 'daily', def.labelAr,
      // V3.312: the login card shows recorded truth — a stale stored
      // day is not today's entry, never a completed bar with no
      // claim button behind it.
      def.id === 'login'
        ? (s.dayKey === D && s.loginDaysMonth.includes(D) ? 1 : 0)
        : def.progress(dayState, { employed, playedMin }),
      def.target, def.rewards, def.optional ?? false, [],
      def.category === 'play' || def.id === 'play60' ? 'دقائق اللعب اليوم' : 'التقدم اليومي',
      // V3.996: login/hour cards declare local recording on the
      // card itself, not only in the details below.
      def.id === 'login' || def.id === 'play60'
        ? 'يومي — بيتصفّر آخر اليوم · تسجيل على جهازك'
        : PERIOD_NATURE.daily
    ));
  return [
    ...dailyCards,
    card(`collect-week:${W}`, 'weekly', 'اجمع 2000 مورد هذا الأسبوع', weekCollected, 2000, [['coins', 2], ['goldPerCitizen', 1]]),
    card(`collect-month35:${M}`, 'monthly', 'اجمع 35000 مورد وادخل 22 يوم', monthCollected, 35000, [['coins', 5], ['goldPerCitizen', 45]], false, [loginReq(22)], 'الموارد المجموعة', 'شهري — بيتصفّر آخر الشهر · الدخول مسجل على جهازك'),
    card(`employ:${M}`, 'monthly', `شغّل ${citizensCountAr(monthEmploymentTarget)}`, employed, monthEmploymentTarget, [['coins', 2], ['goldPerCitizen', 1]]),
    card('invest-500', 'challenge', 'استثمر 500 ذهب في شعبك', s.investedGoldTotal, 500, [['coins', 2]], false, [], 'التقدم', 'تراكمي — لا يتصفّر، مرة واحدة بس'),
    // Challenge missions: the hard, rare ones — same real claims.
    card(`collect-month50:${M}`, 'monthly', 'اجمع 50000 مورد وادخل 18 يوم', monthCollected, 50000, [['coins', 5], ['goldPerCitizen', 45], ['diamonds', 2]], false, [loginReq(18)], 'الموارد المجموعة', 'شهري — يتصفّر آخر الشهر؛ استلم الجائزة قبله'),
    card(`trade-250-month:${M}`, 'monthly', 'تاجر مع 250 لاعب', monthTradePlayers, 250, [['diamonds', 3]], false, [], 'التقدم', 'شهري — يتصفّر آخر الشهر؛ استلم الجائزة قبله'),
    card('invest-2000', 'challenge', 'استثمر 2000 ذهب في شعبك', s.investedGoldTotal, 2000, [['diamonds', 1]], false, [], 'التقدم', 'تراكمي — لا يتصفّر، مرة واحدة بس'),
    { ...card('alliance-once', 'challenge', 'تحالف أكثر من 3 — لسه مش محسوب', s.allianceClaimed ? 1 : 0, 1, [['diamonds', 3]]),
      id: 'alliance', natureAr: 'تحالف جماعي لسه مش متاح', claimed: s.allianceClaimed,
      ready: !s.allianceClaimed && s.ready.includes('alliance'),
      claimIds: !s.allianceClaimed && s.ready.includes('alliance') ? ['alliance'] : [],
      percent: s.allianceClaimed || s.ready.includes('alliance') ? 100 : 0,
      statusAr: s.allianceClaimed ? 'مسجلة مستلمة في حفظك — مرة واحدة'
        : s.ready.includes('alliance') ? 'اكتمل. اضغط استلم الجائزة.'
        : 'لسه مفيش تحالف جماعي مؤكد.' },
    // V3.364: old invite-friend goal — no new progress; the card
    // survives only while a reward is ready (claimable, never
    // confiscated) or claimed (history).
    ...(s.ready.some((id) => id.startsWith('invite-friend:'))
      || s.claimed.some((id) => id.startsWith('invite-friend:'))
      ? [{ ...card('invite-friend-progress', 'challenge', `صديق يدخل 15 يوم ويكمل ساعة اللعب (أنجزت ${inviteDone})`, inviteBest, 15, [['diamonds', 7], ['goldPerCitizen', 10]], false,
          [req('أيام دخول أفضل صديق مسجل', inviteBestFriend.loginDays, 15),
           req('أيام ساعة اللعب منها', inviteBestFriend.hourLoginDays, 15)],
          'أيام الصديق مع ساعة اللعب'),
        id: 'invite-friend', natureAr: 'نظام قديم انتهى — مفيش تقدم جديد، والجاهز لسه قابل للاستلام', claimed: false,
        ready: s.ready.some((id) => id.startsWith('invite-friend:')),
        claimIds: s.ready.filter((id) => id.startsWith('invite-friend:')),
        percent: s.ready.some((id) => id.startsWith('invite-friend:')) ? 100 : pct(inviteBest, 15),
        statusAr: s.ready.some((id) => id.startsWith('invite-friend:'))
          ? 'اكتمل. اضغط استلم الجائزة.'
          : 'مسجلة مستلمة في حفظك — نظام قديم انتهى.' }]
      : []),
    // V3.251: the invite-code reward gets its own card while the
    // box is open (or ready/claimed) so «استلم الجائزة» is actually
    // pressable and the uncovered-treasury reason shows on the card.
    // V3.364: old invite-code goal — card only for ready
    // (claimable), claimed (history) or a pending code (ended,
    // announced, never converted).
    ...(s.ready.includes('invite-code')
      || s.claimed.includes('invite-code') || s.inviteCodePending
      ? [{ ...card('invite-code', 'challenge', 'كود دعوة صديق (نظام قديم انتهى)',
          s.ready.includes('invite-code') || s.claimed.includes('invite-code') ? 1 : 0, 1,
          [['diamonds', 3], ['goldFlat', 300], ['coins', 3], ['goldPerCitizen', 3]],
          false, [], 'انتهى وحلّ محله رابط الإحالة عند فتحه'),
          natureAr: 'نظام قديم انتهى — الجاهز قابل للاستلام، المعلق لا',
          statusAr: s.claimed.includes('invite-code') ? 'مسجلة مستلمة في حفظك ✓'
            : s.ready.includes('invite-code') ? 'اكتمل. اضغط استلم الجائزة.'
            : `الكود «${s.inviteCodePending}» على جهازك وغير متأكد —\nالبديل رابط الإحالة عند فتحه.` }]
      : []),
  ];
}

/** XP per claimed open goal, sized by strength/size (Ahmed
 *  2026-12-14): daily small and scaled by reward value, weekly
 *  medium, monthly/rare big. XP is level progress only — it never
 *  creates money or resources. */
export function xpForClaimedGoal(claimId: string): number {
  const id = claimId.split(':')[0];
  const daily = DAILY_GOAL_POOL.find((d) => d.id === id);
  if (daily) return Math.max(5, Math.min(15, Math.round(5 + dailyGoalRewardScore(daily) / 20)));
  const table: Record<string, number> = {
    'collect-week': 80,
    'collect-month35': 250, 'collect-month50': 300,
    'employ': 150, 'trade-250-month': 300,
    'invest-500': 100, 'invest-2000': 250,
    'invite-code': 50,
  };
  if (id === 'invite-friend') return 300;
  return table[id] ?? 10;
}
export const ALLIANCE_GOAL_XP = 150;
