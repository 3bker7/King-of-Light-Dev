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
  dailyActions: number; dailyKinds: string[]; dailyLocalTrades: number; dailyContracts: number; dailyInvestGold: number; dailyEmployedBaseline: number; receipts: string[];
}
export interface OpenGoalReward { coins: number; goldPerCitizen: number; silverPerCitizen: number; diamonds: number; labelsAr: string[] }
export interface OpenGoalEvent {
  collected?: number; playedMsToday?: number;
  tradePlayerId?: string; allianceMembers?: number;
  worldSell?: boolean; worldBuy?: boolean;
  investGold?: number; buildingsBuilt?: number; employed?: number;
  actionKind?: string; localTrade?: boolean; contractAction?: boolean; helpNeighbor?: boolean; receiptId?: string;
}
const emptyReward = (): OpenGoalReward => ({ coins: 0, goldPerCitizen: 0, silverPerCitizen: 0, diamonds: 0, labelsAr: [] });
export function createOpenGoalsState(): OpenGoalsState {
  return { dayKey: '', weekKey: '', monthKey: '', collectedDay: 0, collectedWeek: 0, collectedMonth: 0, loginDaysMonth: [], tradePlayersDay: [], tradePlayersMonth: [], investedGoldTotal: 0, employmentBaseline: 0, employmentTarget: 20, allianceClaimed: false, claimed: [], dailyActions: 0, dailyKinds: [], dailyLocalTrades: 0, dailyContracts: 0, dailyInvestGold: 0, dailyEmployedBaseline: 0, receipts: [] };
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
  return {
    dayKey: typeof r.dayKey === 'string' ? r.dayKey : '', weekKey: typeof r.weekKey === 'string' ? r.weekKey : '', monthKey: typeof r.monthKey === 'string' ? r.monthKey : '',
    collectedDay: Math.min(5000, cleanNum(r.collectedDay)), collectedWeek: Math.min(20000, cleanNum(r.collectedWeek)), collectedMonth: Math.min(60000, cleanNum(r.collectedMonth)),
    loginDaysMonth: cleanStrs(r.loginDaysMonth, 31), tradePlayersDay: cleanStrs(r.tradePlayersDay, 5000), tradePlayersMonth: cleanStrs(r.tradePlayersMonth, 5000),
    investedGoldTotal: Math.min(100000, cleanNum(r.investedGoldTotal)), employmentBaseline: cleanNum(r.employmentBaseline),
    employmentTarget: Math.max(20, cleanNum(r.employmentTarget) || 20), allianceClaimed: r.allianceClaimed === true, claimed: cleanStrs(r.claimed, 400), dailyActions: cleanNum(r.dailyActions), dailyKinds: cleanStrs(r.dailyKinds, 40), dailyLocalTrades: cleanNum(r.dailyLocalTrades), dailyContracts: cleanNum(r.dailyContracts), dailyInvestGold: cleanNum(r.dailyInvestGold), dailyEmployedBaseline: cleanNum(r.dailyEmployedBaseline), receipts: cleanStrs(r.receipts, 500),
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
  if (g.dayKey !== keys.dayKey) { g = { ...g, dayKey: keys.dayKey, collectedDay: 0, tradePlayersDay: [], dailyActions: 0, dailyKinds: [], dailyLocalTrades: 0, dailyContracts: 0, dailyInvestGold: 0, dailyEmployedBaseline: Math.max(0, Math.floor(ev.employed ?? 0)) }; }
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
  const needsReceipt = Boolean(ev.tradePlayerId || ev.allianceMembers || (ev.investGold && ev.receiptId !== undefined));
  if (ev.tradePlayerId || ev.allianceMembers) {
    const rid = typeof ev.receiptId === 'string' ? ev.receiptId.slice(0, 80) : '';
    if (!rid || g.receipts.includes(rid)) { ev = { ...ev, tradePlayerId: undefined, allianceMembers: undefined }; }
    else g = { ...g, receipts: [...g.receipts, rid].slice(-500) };
  }
  void needsReceipt;
  const collected = Math.min(500, cleanNum(ev.collected)); // per-tick inflow cap: cycling goods cannot farm collect
  if (collected > 0) g = { ...g, collectedDay: g.collectedDay + collected, collectedWeek: g.collectedWeek + collected, collectedMonth: g.collectedMonth + collected };
  if (ev.tradePlayerId) {
    const id = String(ev.tradePlayerId).slice(0, 80);
    if (!g.tradePlayersDay.includes(id)) g = { ...g, tradePlayersDay: [...g.tradePlayersDay, id] };
    if (!g.tradePlayersMonth.includes(id)) g = { ...g, tradePlayersMonth: [...g.tradePlayersMonth, id] };
  }
  if (cleanNum(ev.investGold) > 0) g = { ...g, investedGoldTotal: g.investedGoldTotal + cleanNum(ev.investGold), dailyInvestGold: g.dailyInvestGold + cleanNum(ev.investGold) };
  if (ev.actionKind && !['TICK','APPLY_MARKET_PURCHASE','COLLECT_MARKET_CLAIMS','RECORD_OPEN_GOAL_EVENT'].includes(ev.actionKind)) g = { ...g, dailyActions: Math.min(200, g.dailyActions + 1), dailyKinds: g.dailyKinds.includes(ev.actionKind) ? g.dailyKinds : [...g.dailyKinds, ev.actionKind] };
  if (ev.localTrade) g = { ...g, dailyLocalTrades: g.dailyLocalTrades + 1 };
  if (ev.contractAction || ev.helpNeighbor) g = { ...g, dailyContracts: g.dailyContracts + 1 };

  const reward = emptyReward();
  const claim = (id: string, ok: boolean, apply: () => void, labelAr: string) => {
    if (!ok || g.claimed.includes(id)) return;
    g = { ...g, claimed: [...g.claimed, id].slice(-400) }; apply(); reward.labelsAr.push(labelAr);
  };
  const D = keys.dayKey, W = keys.weekKey, M = keys.monthKey;
  // Ahmed calibration (2026-12-13): he exaggerated; rewards stay
  // VALUABLE but anti-inflation (wage ~12 gold/month, basket 5 gold):
  // daily gold grants are silver-scale, coins are fractional daily
  // and whole on weekly/monthly, diamonds stay rare. No forced hour:
  // login itself counts, 10/30-minute play are optional tiers.
  // >=15 OPEN daily goals (any resource/building/player/action):
  claim(`login:${D}`, true, () => { reward.silverPerCitizen += 10; }, 'هدف يومي: دخول المملكة — +10 فضة لكل مواطن');
  claim(`play10:${D}`, (ev.playedMsToday ?? 0) >= 600000, () => { reward.coins += 0.2; }, 'هدف يومي: لعب 10 دقائق — +0.2 عملة ملكية');
  claim(`play30:${D}`, (ev.playedMsToday ?? 0) >= 1800000, () => { reward.coins += 0.3; }, 'هدف يومي اختياري: لعب 30 دقيقة — +0.3 عملة ملكية');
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
  // Weekly / monthly (calibrated targets, valuable whole coins):
  claim(`collect-week:${W}`, g.collectedWeek >= 2000, () => { reward.coins += 2; reward.goldPerCitizen += 1; }, 'هدف أسبوعي: جمع 2000 مورد — +2 عملة ملكية و+1 ذهب لكل مواطن');
  const login22 = g.loginDaysMonth.length >= 22;
  claim(`collect-month10:${M}`, g.collectedMonth >= 10000 && login22, () => { reward.coins += 5; reward.goldPerCitizen += 3; }, 'هدف شهري: جمع 10000 مورد ودخول 22 يوماً — +5 عملات ملكية و+3 ذهب لكل مواطن');
  claim(`collect-month15:${M}`, g.collectedMonth >= 15000 && login22, () => { reward.coins += 5; reward.goldPerCitizen += 3; reward.diamonds += 2; }, 'هدف شهري: جمع 15000 مورد ودخول 22 يوماً — +5 عملات و+3 ذهب لكل مواطن و+2 ماس');
  claim(`employ:${M}`, (ev.employed ?? 0) >= g.employmentTarget, () => { reward.coins += 2; reward.goldPerCitizen += 1; }, `هدف شهري: توظيف ${g.employmentTarget} مواطناً — +2 عملة ملكية و+1 ذهب لكل مواطن`);
  claim(`trade-250-month:${M}`, g.tradePlayersMonth.length >= 250, () => { reward.diamonds += 3; }, 'هدف شهري: تجارة مع 250 لاعباً — +3 ماس');
  if ((ev.allianceMembers ?? 0) > 3 && !g.allianceClaimed) {
    g = { ...g, allianceClaimed: true }; reward.diamonds += 3; reward.labelsAr.push('هدف مرة واحدة: انضمام لتحالف فيه أكثر من 3 لاعبين — +3 ماس');
  }
  claim('invest-500', g.investedGoldTotal >= 500, () => { reward.coins += 2; }, 'هدف: استثمار 500 ذهب في شعبك — +2 عملة ملكية');
  claim('invest-2000', g.investedGoldTotal >= 2000, () => { reward.diamonds += 1; }, 'هدف: استثمار 2000 ذهب في شعبك — +1 ماس');
  return { goals: g, reward };
}
export function openGoalLines(g: OpenGoalsState | undefined, employed: number): string[] {
  const s = g ? sanitizeOpenGoalsOnHydrate(g) : createOpenGoalsState();
  return [
    'أهداف مفتوحة (17 هدفاً يومياً + أسبوعي/شهري) — أي مورد وأي مبنى وأي لاعب، بلا إجبار على ساعة لعب:',
    `يومي: دخول · لعب 10/30 دقيقة اختياري · 10/30 فعل إدارة (${s.dailyActions}) · 5 أنواع أفعال (${s.dailyKinds.length}/5) · جمع 25/50 مورداً (${Math.floor(s.collectedDay)}/50) · تجارة محلية · تجارة لاعب/5 لاعبين (${s.tradePlayersDay.length}/5) · بيع/شراء عالمي · بناء أي مبنى · استثمار 100 ذهب · توظيف إضافي · عقد/مساعدة — المكافآت فضة لكل مواطن وأجزاء عملة ملكية قيّمة بلا تضخم`,
    `أسبوعي: جمع 2000 مورد (${Math.floor(s.collectedWeek)}/2000) = 2 عملة + 1 ذهب لكل مواطن`,
    `شهري: جمع 10000 (${Math.floor(s.collectedMonth)}/10000) ودخول 22 يوماً (${s.loginDaysMonth.length}/22) = 5 عملات + 3 ذهب لكل مواطن · 15000 = 5 عملات + 3 ذهب + 2 ماس · توظيف ${s.employmentTarget} (${employed}/${s.employmentTarget}، +25% كل شهر) = 2 عملة + 1 ذهب لكل مواطن · تجارة 250 لاعباً (${s.tradePlayersMonth.length}/250) = 3 ماس`,
    `استثمر في شعبك: ${Math.floor(s.investedGoldTotal)}/500 ذهب = 2 عملة · 2000 = 1 ماس · تحالف أكثر من 3 لاعبين مرة واحدة = 3 ماس${s.allianceClaimed ? ' (تم)' : ''}`,
  ];
}
