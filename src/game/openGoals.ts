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
export interface OpenGoalsState {
  dayKey: string; weekKey: string; monthKey: string;
  collectedDay: number; collectedWeek: number; collectedMonth: number;
  loginDaysMonth: string[];
  tradePlayersDay: string[]; tradePlayersMonth: string[];
  investedGoldTotal: number;
  employmentBaseline: number; employmentTarget: number;
  allianceClaimed: boolean;
  claimed: string[];
  dailyActions: number; dailyKinds: string[]; dailyKindCounts: Record<string, number>; dailyLocalTrades: number; dailyContracts: number; dailyInvestGold: number; dailyEmployedBaseline: number; receipts: string[]; lastGoalMs: number;
  accountCreatedMs: number; inviteFriends: Record<string, { loginDays: string[]; hourDays: string[] }>;
}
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
  return nowMs - g.accountCreatedMs <= INVITE_CODE_WINDOW_MS && !g.claimed.includes('invite-code');
}
export function createOpenGoalsState(): OpenGoalsState {
  return { dayKey: '', weekKey: '', monthKey: '', collectedDay: 0, collectedWeek: 0, collectedMonth: 0, loginDaysMonth: [], tradePlayersDay: [], tradePlayersMonth: [], investedGoldTotal: 0, employmentBaseline: 0, employmentTarget: 20, allianceClaimed: false, claimed: [], dailyActions: 0, dailyKinds: [], dailyKindCounts: {}, dailyLocalTrades: 0, dailyContracts: 0, dailyInvestGold: 0, dailyEmployedBaseline: 0, receipts: [], lastGoalMs: 0, accountCreatedMs: 0, inviteFriends: {} };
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
    dailyActions: Math.min(200, Math.floor(cleanNum(r.dailyActions))), dailyKinds: cleanStrs(r.dailyKinds, 40), dailyKindCounts: kindCounts,
    dailyLocalTrades: Math.floor(cleanNum(r.dailyLocalTrades)), dailyContracts: Math.floor(cleanNum(r.dailyContracts)),
    dailyInvestGold: cleanNum(r.dailyInvestGold), dailyEmployedBaseline: Math.floor(cleanNum(r.dailyEmployedBaseline)),
    receipts: cleanStrs(r.receipts, 500), lastGoalMs: cleanNum(r.lastGoalMs),
    accountCreatedMs: cleanNum(r.accountCreatedMs),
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
/** Employment target: at least 20, else +25% over the month-start crew. */
export function employmentGoalTarget(currentEmployed: number): number {
  return Math.max(20, Math.ceil(Math.max(0, currentEmployed) * 1.25));
}
export function recordOpenGoalEvent(prev: OpenGoalsState | undefined, ev: OpenGoalEvent, nowMs: number): { goals: OpenGoalsState; reward: OpenGoalReward } {
  const keys = openGoalPeriodKeys(nowMs);
  let g: OpenGoalsState = { ...(prev ? sanitizeOpenGoalsOnHydrate(prev) : createOpenGoalsState()) };
  // Anti-cheat clock law: goal time never runs backward. A device
  // clock moved back to an unclaimed past day claims nothing (small
  // 5-minute tolerance for timezone/clock correction jitter).
  if (g.lastGoalMs > 0 && nowMs < g.lastGoalMs - 300000) return { goals: g, reward: emptyReward() };
  if (!g.accountCreatedMs && g.lastGoalMs === 0 && g.claimed.length === 0 && g.loginDaysMonth.length === 0) g = { ...g, accountCreatedMs: nowMs };
  g = { ...g, lastGoalMs: Math.max(g.lastGoalMs, nowMs) };
  if (g.dayKey !== keys.dayKey) { g = { ...g, dayKey: keys.dayKey, collectedDay: 0, tradePlayersDay: [], dailyActions: 0, dailyKinds: [], dailyKindCounts: {}, dailyLocalTrades: 0, dailyContracts: 0, dailyInvestGold: 0, dailyEmployedBaseline: Math.max(0, Math.floor(ev.employed ?? 0)) }; }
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
  if (ev.tradePlayerId || ev.allianceMembers || ev.helpNeighbor || ev.inviteCode || ev.inviteFriendId) {
    const rid = typeof ev.receiptId === 'string' ? ev.receiptId.slice(0, 80) : '';
    if (!rid || g.receipts.includes(rid)) { ev = { ...ev, tradePlayerId: undefined, allianceMembers: undefined, helpNeighbor: undefined, inviteCode: undefined, inviteFriendId: undefined }; }
    else g = { ...g, receipts: [...g.receipts, rid].slice(-500) };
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
  if (ev.inviteFriendId && ev.inviteFriendLoginDay && /^\d{4}-\d{2}-\d{2}$/.test(ev.inviteFriendLoginDay)) {
    const fid = String(ev.inviteFriendId).slice(0, 80);
    const cur = g.inviteFriends[fid] ?? { loginDays: [], hourDays: [] };
    const loginDays = cur.loginDays.includes(ev.inviteFriendLoginDay) ? cur.loginDays : [...cur.loginDays, ev.inviteFriendLoginDay];
    const hourDays = ev.inviteFriendHourDone && !cur.hourDays.includes(ev.inviteFriendLoginDay) ? [...cur.hourDays, ev.inviteFriendLoginDay] : cur.hourDays;
    g = { ...g, inviteFriends: { ...g.inviteFriends, [fid]: { loginDays, hourDays } } };
  }

  const reward = emptyReward();
  const claim = (id: string, ok: boolean, apply: () => void, labelAr: string) => {
    if (!ok || g.claimed.includes(id)) return;
    g = { ...g, claimed: [...g.claimed, id].slice(-10000) }; apply(); reward.labelsAr.push(labelAr);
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
  claim(`login:${D}`, true, () => { reward.silverPerCitizen += 10; }, 'هدف يومي: دخول المملكة — +10 فضة لكل مواطن');
  claim(`play10:${D}`, (ev.playedMsToday ?? 0) >= 600000, () => { reward.coins += 0.2; }, 'هدف يومي: لعب 10 دقائق — +0.2 عملة ملكية');
  claim(`play30:${D}`, (ev.playedMsToday ?? 0) >= 1800000, () => { reward.coins += 0.3; }, 'هدف يومي اختياري: لعب 30 دقيقة — +0.3 عملة ملكية');
  claim(`play60:${D}`, (ev.playedMsToday ?? 0) >= 3600000, () => { reward.coins += 1; }, 'هدف يومي اختياري: دخول ولعب ساعة على الأقل — +1 عملة ملكية، غير إجباري');
  claim(`actions10:${D}`, g.dailyActions >= 10, () => { reward.silverPerCitizen += 10; }, 'هدف يومي: 10 أفعال إدارة — +10 فضة لكل مواطن');
  claim(`actions30:${D}`, g.dailyActions >= 30, () => { reward.coins += 0.2; }, 'هدف يومي: 30 فعل إدارة — +0.2 عملة ملكية');
  claim(`kinds5:${D}`, g.dailyKinds.length >= 5, () => { reward.silverPerCitizen += 15; }, 'هدف يومي: 5 أنواع أفعال مختلفة — +15 فضة لكل مواطن');
  claim(`collect25:${D}`, g.collectedDay >= 25, () => { reward.silverPerCitizen += 15; }, 'هدف يومي: جمع 25 مورداً — +15 فضة لكل مواطن');
  claim(`collect-day:${D}`, g.collectedDay >= 50, () => { reward.coins += 0.5; reward.silverPerCitizen += 25; }, 'هدف يومي: جمع 50 مورداً — +0.5 عملة ملكية و+25 فضة لكل مواطن');
  claim(`local-trade:${D}`, g.dailyLocalTrades >= 1, () => { reward.silverPerCitizen += 15; }, 'هدف يومي: تجارة محلية — +15 فضة لكل مواطن');
  claim(`trade-player-day:${D}`, g.tradePlayersDay.length >= 1, () => { reward.coins += 0.5; }, 'هدف يومي: تجارة مع لاعب — +0.5 عملة ملكية');
  claim(`trade-5-day:${D}`, g.tradePlayersDay.length >= 5, () => { reward.silverPerCitizen += 50; }, 'هدف يومي: تجارة مع 5 لاعبين — +50 فضة لكل مواطن');
  claim(`world-sell:${D}`, ev.worldSell === true, () => { reward.coins += 0.3; }, 'هدف يومي: بيع بالسوق العالمي — +0.3 عملة ملكية');
  claim(`world-buy:${D}`, ev.worldBuy === true, () => { reward.silverPerCitizen += 25; }, 'هدف يومي: شراء بالسوق العالمي — +25 فضة لكل مواطن');
  claim(`build-day:${D}`, (ev.buildingsBuilt ?? 0) >= 1, () => { reward.silverPerCitizen += 25; }, 'هدف يومي: بناء أي مبنى — +25 فضة لكل مواطن');
  claim(`invest-day:${D}`, g.dailyInvestGold >= 100, () => { reward.coins += 0.3; }, 'هدف يومي: استثمار 100 ذهب في شعبك — +0.3 عملة ملكية');
  claim(`employ-plus:${D}`, (ev.employed ?? 0) > g.dailyEmployedBaseline && g.dailyEmployedBaseline > 0, () => { reward.silverPerCitizen += 25; }, 'هدف يومي: توظيف مواطن إضافي — +25 فضة لكل مواطن');
  claim(`contract-day:${D}`, g.dailyContracts >= 1, () => { reward.coins += 0.3; }, 'هدف يومي: عقد/مساعدة جار — +0.3 عملة ملكية');
  // Our own added goals (valuable, balanced, cooperation-leaning):
  claim(`local-trade3:${D}`, g.dailyLocalTrades >= 3, () => { reward.coins += 0.3; }, 'هدف يومي: 3 تجارات محلية — +0.3 عملة ملكية');
  claim(`contract2:${D}`, g.dailyContracts >= 2, () => { reward.silverPerCitizen += 25; }, 'هدف يومي: عقدان/مساعدتان لجيران — +25 فضة لكل مواطن');
  // Weekly / monthly (calibrated targets, valuable whole coins):
  claim(`collect-week:${W}`, g.collectedWeek >= 2000, () => { reward.coins += 2; reward.goldPerCitizen += 1; }, 'هدف أسبوعي: جمع 2000 مورد — +2 عملة ملكية و+1 ذهب لكل مواطن');
  // Ahmed exact monthly table (2026-12-13), mixed with valuable
  // economic balancing: rewards are treasury-funded (V3.169) and
  // deferred un-claimed if the treasury cannot cover them, so the
  // generous table never mints money or breaks silver conservation.
  const login22 = g.loginDaysMonth.length >= 22;
  const login18 = g.loginDaysMonth.length >= 18;
  claim(`collect-month35:${M}`, g.collectedMonth >= 35000 && login22, () => { reward.coins += 5; reward.goldPerCitizen += 45; }, 'هدف شهري: جمع 35000 مورد ودخول 22 يوماً — +5 عملات ملكية و+45 ذهب لكل مواطن');
  claim(`collect-month50:${M}`, g.collectedMonth >= 50000 && login18, () => { reward.coins += 5; reward.goldPerCitizen += 45; reward.diamonds += 2; }, 'هدف شهري: جمع 50000 مورد ودخول 18 يوماً — +5 عملات و+45 ذهب لكل مواطن و+2 ماس');
  claim(`employ:${M}`, (ev.employed ?? 0) >= g.employmentTarget, () => { reward.coins += 2; reward.goldPerCitizen += 1; }, `هدف شهري: توظيف ${g.employmentTarget} مواطناً — +2 عملة ملكية و+1 ذهب لكل مواطن`);
  claim(`trade-250-month:${M}`, g.tradePlayersMonth.length >= 250, () => { reward.diamonds += 3; }, 'هدف شهري: تجارة مع 250 لاعباً — +3 ماس');
  if ((ev.allianceMembers ?? 0) > 3 && !g.allianceClaimed) {
    g = { ...g, allianceClaimed: true }; reward.diamonds += 3; reward.labelsAr.push('هدف مرة واحدة: انضمام لتحالف فيه أكثر من 3 لاعبين — +3 ماس');
  }
  claim('invest-500', g.investedGoldTotal >= 500, () => { reward.coins += 2; }, 'هدف: استثمار 500 ذهب في شعبك — +2 عملة ملكية');
  claim('invest-2000', g.investedGoldTotal >= 2000, () => { reward.diamonds += 1; }, 'هدف: استثمار 2000 ذهب في شعبك — +1 ماس');
  // Ahmed endless invite-friend goal (2026-12-13), exact: EVERY
  // invited friend who logs in 15 days AND completes the daily hour
  // mission on those days earns the inviter 7 diamonds + 10 gold per
  // citizen — no cap on friends, once per friend, receipt-backed
  // progress only (anti-cheat law above).
  for (const [fid, f] of Object.entries(g.inviteFriends)) {
    const hourLoginDays = f.hourDays.filter((d) => f.loginDays.includes(d)).length;
    claim(`invite-friend:${fid}`, f.loginDays.length >= 15 && hourLoginDays >= 15,
      () => { reward.diamonds += 7; reward.goldPerCitizen += 10; },
      'هدف دعوة صديق: صديق دخل 15 يوماً وأكمل مهمة الساعة اليومية — +7 ماس و+10 ذهب لكل مواطن');
  }
  // New player code reward, exact: 3 diamonds + 300 gold + 3 royal
  // coins + 3 gold per citizen. Code box: new account only, first
  // 10 hours, then closes forever; self-invite rejected.
  claim('invite-code', !!ev.inviteCode && ev.inviteCode !== ev.ownPlayerId && inviteCodeBoxOpen(g, nowMs),
    () => { reward.diamonds += 3; reward.goldFlat += 300; reward.coins += 3; reward.goldPerCitizen += 3; },
    'كود دعوة صديق: +3 ماس و+300 ذهب و+3 عملات ملكية و+3 ذهب لكل مواطن');
  return { goals: g, reward };
}
export function openGoalLines(g: OpenGoalsState | undefined, employed: number): string[] {
  const s = g ? sanitizeOpenGoalsOnHydrate(g) : createOpenGoalsState();
  return [
    'أهداف مفتوحة (20 هدفاً يومياً + أسبوعي/شهري) — أي مورد وأي مبنى وأي لاعب، وساعة اللعب اختيارية غير إجبارية:',
    `يومي: دخول · لعب 10/30 دقيقة اختياري · دخول ولعب ساعة على الأقل اختياري = 1 عملة ملكية · 10/30 فعل إدارة (${s.dailyActions}) · 5 أنواع أفعال (${s.dailyKinds.length}/5) · جمع 25/50 مورداً (${Math.floor(s.collectedDay)}/50) · تجارة محلية · تجارة لاعب/5 لاعبين (${s.tradePlayersDay.length}/5) · بيع/شراء عالمي · بناء أي مبنى · استثمار 100 ذهب · توظيف إضافي · عقد/مساعدة — المكافآت فضة لكل مواطن وأجزاء عملة ملكية قيّمة بلا تضخم`,
    `أسبوعي: جمع 2000 مورد (${Math.floor(s.collectedWeek)}/2000) = 2 عملة + 1 ذهب لكل مواطن`,
    `شهري: جمع 35000 (${Math.floor(s.collectedMonth)}/35000) ودخول 22 يوماً (${s.loginDaysMonth.length}/22) = 5 عملات + 45 ذهب لكل مواطن · 50000 ودخول 18 يوماً (${s.loginDaysMonth.length}/18) = 5 عملات + 45 ذهب + 2 ماس · توظيف ${s.employmentTarget} (${employed}/${s.employmentTarget}، +25% كل شهر) = 2 عملة + 1 ذهب لكل مواطن · تجارة 250 لاعباً (${s.tradePlayersMonth.length}/250) = 3 ماس`,
    `دعوة صديق بلا نهاية: كل صديق يدخل 15 يوماً ويكمل مهمة الساعة اليومية = 7 ماس + 10 ذهب لكل مواطن (أصدقاء مسجلون: ${Object.keys(s.inviteFriends).length}) · كود الدعوة للحساب الجديد أول 10 ساعات فقط ثم يغلق للأبد = 3 ماس + 300 ذهب + 3 عملات + 3 ذهب لكل مواطن`,
    `استثمر في شعبك: ${Math.floor(s.investedGoldTotal)}/500 ذهب = 2 عملة · 2000 = 1 ماس · تحالف أكثر من 3 لاعبين مرة واحدة = 3 ماس${s.allianceClaimed ? ' (تم)' : ''}`,
  ];
}

/** V3.194 (احمد): UI/UX cards for daily/weekly/monthly goals +
 *  challenge missions. Pure view over real recorded progress and
 *  real claims — no new rewards, no invented progress. Play-time
 *  goals show no fake minutes (not stored): claimed or optional. */
export type OpenGoalPeriod = 'daily' | 'weekly' | 'monthly' | 'challenge';
export interface OpenGoalCard {
  id: string; period: OpenGoalPeriod; labelAr: string;
  progress: number | null; target: number; rewardAr: string;
  claimed: boolean; optional?: boolean;
}
export function openGoalCards(
  g: OpenGoalsState | undefined, employed: number, nowMs: number
): OpenGoalCard[] {
  const s = g ? sanitizeOpenGoalsOnHydrate(g) : createOpenGoalsState();
  const { dayKey: D, weekKey: W, monthKey: M } = openGoalPeriodKeys(nowMs);
  const has = (id: string) => s.claimed.includes(id);
  const card = (
    id: string, period: OpenGoalPeriod, labelAr: string,
    progress: number | null, target: number, rewardAr: string,
    optional = false
  ): OpenGoalCard => ({
    id, period, labelAr,
    progress: progress === null ? null : Math.min(Math.floor(progress), target),
    target, rewardAr, claimed: has(id), optional,
  });
  const inviteDone = Object.keys(s.inviteFriends).filter((fid) =>
    has(`invite-friend:${fid}`)).length;
  const inviteBest = Math.max(0, ...Object.values(s.inviteFriends).map((f) =>
    Math.min(f.loginDays.length, f.hourDays.filter((d) => f.loginDays.includes(d)).length)));
  return [
    card(`login:${D}`, 'daily', 'دخول المملكة اليوم', has(`login:${D}`) ? 1 : 0, 1, '+10 فضة لكل مواطن'),
    card(`play10:${D}`, 'daily', 'لعب 10 دقائق', null, 10, '+0.2 عملة ملكية', true),
    card(`play30:${D}`, 'daily', 'لعب 30 دقيقة', null, 30, '+0.3 عملة ملكية', true),
    card(`play60:${D}`, 'daily', 'دخول ولعب ساعة على الأقل', null, 60, '+1 عملة ملكية', true),
    card(`actions10:${D}`, 'daily', '10 أفعال إدارة', s.dailyActions, 10, '+10 فضة لكل مواطن'),
    card(`actions30:${D}`, 'daily', '30 فعل إدارة', s.dailyActions, 30, '+0.2 عملة ملكية'),
    card(`kinds5:${D}`, 'daily', '5 أنواع أفعال مختلفة', s.dailyKinds.length, 5, '+15 فضة لكل مواطن'),
    card(`collect25:${D}`, 'daily', 'جمع 25 مورداً — أي مورد', s.collectedDay, 25, '+15 فضة لكل مواطن'),
    card(`collect-day:${D}`, 'daily', 'جمع 50 مورداً — أي مورد', s.collectedDay, 50, '+0.5 عملة و+25 فضة لكل مواطن'),
    card(`local-trade:${D}`, 'daily', 'تجارة محلية واحدة', s.dailyLocalTrades, 1, '+15 فضة لكل مواطن'),
    card(`local-trade3:${D}`, 'daily', '3 تجارات محلية', s.dailyLocalTrades, 3, '+0.3 عملة ملكية'),
    card(`trade-player-day:${D}`, 'daily', 'تجارة مع لاعب', s.tradePlayersDay.length, 1, '+0.5 عملة ملكية'),
    card(`trade-5-day:${D}`, 'daily', 'تجارة مع 5 لاعبين', s.tradePlayersDay.length, 5, '+50 فضة لكل مواطن'),
    card(`world-sell:${D}`, 'daily', 'بيع مرة في السوق العالمي', has(`world-sell:${D}`) ? 1 : 0, 1, '+0.3 عملة ملكية'),
    card(`world-buy:${D}`, 'daily', 'شراء مرة من السوق العالمي', has(`world-buy:${D}`) ? 1 : 0, 1, '+25 فضة لكل مواطن'),
    card(`build-day:${D}`, 'daily', 'بناء أي مبنى', has(`build-day:${D}`) ? 1 : 0, 1, '+25 فضة لكل مواطن'),
    card(`invest-day:${D}`, 'daily', 'استثمار 100 ذهب في شعبك', s.dailyInvestGold, 100, '+0.3 عملة ملكية'),
    card(`employ-plus:${D}`, 'daily', 'توظيف مواطن إضافي', has(`employ-plus:${D}`) ? 1 : 0, 1, '+25 فضة لكل مواطن'),
    card(`contract-day:${D}`, 'daily', 'عقد أو مساعدة جار', s.dailyContracts, 1, '+0.3 عملة ملكية'),
    card(`contract2:${D}`, 'daily', 'عقدان أو مساعدتان لجيران', s.dailyContracts, 2, '+25 فضة لكل مواطن'),
    card(`collect-week:${W}`, 'weekly', 'جمع 2000 مورد — أي مورد', s.collectedWeek, 2000, '+2 عملة و+1 ذهب لكل مواطن'),
    card(`collect-month35:${M}`, 'monthly', 'جمع 35000 مورد ودخول 22 يوماً', s.collectedMonth, 35000, '+5 عملات و+45 ذهب لكل مواطن'),
    card(`employ:${M}`, 'monthly', `توظيف ${s.employmentTarget} مواطناً (+25% شهرياً)`, employed, s.employmentTarget, '+2 عملة و+1 ذهب لكل مواطن'),
    card('invest-500', 'monthly', 'استثمار 500 ذهب في شعبك', s.investedGoldTotal, 500, '+2 عملة ملكية'),
    // Challenge missions: the hard, rare ones — same real claims.
    card(`collect-month50:${M}`, 'challenge', 'تحدي الشهر: جمع 50000 مورد ودخول 18 يوماً', s.collectedMonth, 50000, '+5 عملات و+45 ذهب لكل مواطن و+2 ماس'),
    card(`trade-250-month:${M}`, 'challenge', 'تحدي الشهر: تجارة مع 250 لاعباً', s.tradePlayersMonth.length, 250, '+3 ماس'),
    card('invest-2000', 'challenge', 'تحدي الاستثمار: 2000 ذهب في شعبك', s.investedGoldTotal, 2000, '+1 ماس'),
    { id: 'alliance', period: 'challenge', labelAr: 'تحدي التحالف: انضمام لتحالف فيه أكثر من 3 لاعبين', progress: s.allianceClaimed ? 1 : 0, target: 1, rewardAr: '+3 ماس — مرة واحدة', claimed: s.allianceClaimed },
    { id: 'invite-friend', period: 'challenge', labelAr: `تحدي دعوة صديق: يدخل 15 يوماً ويكمل مهمة الساعة (أنجزت ${inviteDone})`, progress: Math.min(inviteBest, 15), target: 15, rewardAr: '+7 ماس و+10 ذهب لكل مواطن — بلا نهاية', claimed: false },
  ];
}
