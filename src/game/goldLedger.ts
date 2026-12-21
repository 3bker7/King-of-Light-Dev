import { MAX_LEDGER_ENTRIES, MONTH_DAYS } from './constants';
import { kingsCoinWorldSilver } from './kingsCoin';
import { formatGoldAmountAr, formatSilverAr, purseAdd, purseValueSilver, roundToCopperStep, SILVER_PER_GOLD } from './silver';
import type {
  Citizen,
  KingsCoinState,
  LedgerEntry,
  LedgerKind,
  PalaceOfPeople,
  PeoplesBank,
  WorldDemandState,
} from './types';

export type GoldAccount = 'treasury' | 'citizens' | 'palace' | 'bank';

export const ACCOUNT_LABELS_AR: Record<GoldAccount, string> = {
  treasury: 'خزينة المملكة',
  citizens: 'المواطنون',
  palace: 'قصر الشعب',
  bank: 'بنك الشعب',
};

/**
 * V3.280: is this row a treasury cash movement? Classification by
 * kind first: palace_funding is the People's Palace valve topping
 * the treasury up for wages — real money INTO the treasury whose
 * label ('تغطية قصر الشعب لعجز الخزينة') never contained the
 * treasury name, so text-only matching hid it from treasury totals.
 */
export function isTreasuryLedgerEntry(
  entry: LedgerEntry | null | undefined
): boolean {
  if (!entry) return false;
  if (entry.kind === 'palace_funding') return true;
  if (typeof entry.labelAr !== 'string') return false;
  if (entry.labelAr.includes(ACCOUNT_LABELS_AR.treasury)) return true;
  // V3.375: three treasury credits whose legacy labels never named
  // the treasury, so the recorded net ignored money that really
  // moved (Instinct's constant +841 gold 31 silver gap). Recognise
  // the exact legacy shapes so existing saves reconcile again.
  // The upkeep duplicate ('صيانة المباني والمرافق') is deliberately
  // absent: transferGold already booked that movement.
  return (
    (entry.kind === 'trade' &&
      entry.labelAr.startsWith('تصدير فائض حقيقي للممالك المجاورة')) ||
    (entry.kind === 'shop' && entry.labelAr === 'ضرائب أعمال خاصة') ||
    (entry.kind === 'fine' && entry.labelAr === 'غرامات سرقة مضبوطة')
  );
}

export interface GoldStateSlice {
  gold: number;
  treasurySilver?: number;
  citizenWealth: number;
  palaceOfPeople: PalaceOfPeople;
  peoplesBank: PeoplesBank;
  ledger: LedgerEntry[];
  day: number;
  citizens?: Citizen[];
}

export interface CitizenGoldShare {
  citizenId: number;
  amount: number;
}

export interface TransferGoldParams {
  from: GoldAccount;
  to: GoldAccount;
  amount: number;
  kind: LedgerKind;
  labelAr: string;
  citizenId?: number;
  citizenShares?: ReadonlyArray<CitizenGoldShare>;
  exact?: boolean;
  logNonTreasury?: boolean;
  day?: number;
}

export interface TransferGoldResult<S extends GoldStateSlice> {
  state: S;
  moved: number;
  ok: boolean;
}

let goldLedgerSeq = 1;

export function syncGoldLedgerCounter(ledger: ReadonlyArray<LedgerEntry>): void {
  for (let i = 0; i < ledger.length; i++) {
    const entry = ledger[i];
    if (!entry || typeof entry.id !== 'string') continue;
    const match = /^led-\d+-(\d+)$/.exec(entry.id);
    if (match) {
      const seq = Number(match[1]);
      if (Number.isFinite(seq) && seq > goldLedgerSeq) {
        goldLedgerSeq = seq;
      }
    }
  }
}

/**
 * Mega-audit Tier 6 (F4): deterministic reseed for the offline path —
 * sets the counter to EXACTLY the highest suffix in the ledger being
 * restored, so a replayed restore mints identical entry ids.
 */
export function goldLedgerSeqHighWater(): number { return goldLedgerSeq; }
export function reseedGoldLedgerCounter(
  ledger: ReadonlyArray<LedgerEntry> | undefined,
  floor = 1
): void {
  let max = Math.max(1, Math.floor(floor) || 1);
  if (Array.isArray(ledger)) {
    for (const entry of ledger) {
      if (!entry || typeof entry.id !== 'string') continue;
      const match = /^led-\d+-(\d+)$/.exec(entry.id);
      if (match) {
        const seq = Number(match[1]);
        if (Number.isFinite(seq) && seq > max) max = seq;
      }
    }
  }
  goldLedgerSeq = max;
}

/** Exact cash movement of one entry in silver. Legacy gold-only
 * entries convert at 100 silver per gold; memo/checkpoint rows move 0. */
export function ledgerEntrySilver(entry: LedgerEntry): number {
  if (!entry || entry.kind === 'month_total') return 0;
  if (typeof entry.amountSilver === 'number' && Number.isFinite(entry.amountSilver)) {
    return roundToCopperStep(entry.amountSilver);
  }
  return typeof entry.amount === 'number' && Number.isFinite(entry.amount)
    ? roundToCopperStep(entry.amount * SILVER_PER_GOLD)
    : 0;
}

/** Explanatory silver that did not move. New memo rows carry
 * memoSilver; legacy crown memo rows (cash 0, silver named in the
 * label) are read from their label. Private payroll_tax is cash
 * (amountSilver > 0, no memoSilver) and is never memo. */
export function ledgerMemoSilver(entry: LedgerEntry): number {
  if (!entry || (entry.kind !== 'payroll_due' && entry.kind !== 'payroll_tax')) return 0;
  if (typeof entry.memoSilver === 'number' && Number.isFinite(entry.memoSilver)) {
    return Math.max(0, roundToCopperStep(entry.memoSilver));
  }
  if (ledgerEntrySilver(entry) !== 0) return 0;
  // V3.1567: memo labels may name gold and silver («2 ذهب و50.5
  // فضة») or whole gold («3 ذهب»); legacy raw silver still reads.
  const label = entry.labelAr ?? '';
  const goldSilver = /(\d+(?:\.\d+)?)\s*ذهب\s*و\s*(\d+(?:\.\d+)?)\s*فضة/.exec(label);
  if (goldSilver) {
    return Math.max(0, roundToCopperStep(
      Number(goldSilver[1]) * SILVER_PER_GOLD + Number(goldSilver[2])));
  }
  const m = /(\d+(?:\.\d+)?)\s*فضة/.exec(label);
  if (m) return Math.max(0, roundToCopperStep(Number(m[1])));
  const goldOnly = /(\d+(?:\.\d+)?)\s*ذهب/.exec(label);
  return goldOnly
    ? Math.max(0, roundToCopperStep(Number(goldOnly[1]) * SILVER_PER_GOLD))
    : 0;
}

export function ledgerMonthStart(day: number): number {
  const safeDay = Math.max(1, Math.floor(day) || 1);
  return Math.floor((safeDay - 1) / MONTH_DAYS) * MONTH_DAYS + 1;
}

type MonthCheckpoint = NonNullable<LedgerEntry['monthCheckpoint']>;

function cleanCheckpoint(raw: MonthCheckpoint): MonthCheckpoint {
  const clean = (v: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, roundToCopperStep(v)) : 0;
  return {
    monthStart: raw.monthStart <= 0 ? 0 : ledgerMonthStart(raw.monthStart),
    inSilver: clean(raw.inSilver),
    outSilver: clean(raw.outSilver),
    treasuryInSilver: clean(raw.treasuryInSilver),
    treasuryOutSilver: clean(raw.treasuryOutSilver),
    memoDueSilver: clean(raw.memoDueSilver),
    memoTaxSilver: clean(raw.memoTaxSilver),
  };
}

/**
 * Cap the VISIBLE ledger without erasing month totals (V3.256):
 * rows evicted by the cap fold into one saved 'month_total'
 * checkpoint per month (cash in/out and memo due/tax in exact
 * silver). Checkpoints count toward the cap, so the ledger stays
 * bounded; the newest months' totals are the ones retained.
 */
export function trimLedgerEntries(
  existing: LedgerEntry[],
  maxEntries: number = MAX_LEDGER_ENTRIES
): LedgerEntry[] {
  if (!Array.isArray(existing) || existing.length <= maxEntries) return existing;
  const checkpoints = new Map<number, MonthCheckpoint>();
  const regular: LedgerEntry[] = [];
  for (const entry of existing) {
    if (entry?.kind === 'month_total' && entry.monthCheckpoint) {
      const cp = cleanCheckpoint(entry.monthCheckpoint);
      const prev = checkpoints.get(cp.monthStart);
      checkpoints.set(cp.monthStart, prev ? {
        monthStart: cp.monthStart,
        inSilver: prev.inSilver + cp.inSilver,
        outSilver: prev.outSilver + cp.outSilver,
        treasuryInSilver: prev.treasuryInSilver + cp.treasuryInSilver,
        treasuryOutSilver: prev.treasuryOutSilver + cp.treasuryOutSilver,
        memoDueSilver: prev.memoDueSilver + cp.memoDueSilver,
        memoTaxSilver: prev.memoTaxSilver + cp.memoTaxSilver,
      } : cp);
    } else if (entry) {
      regular.push(entry);
    }
  }
  while (checkpoints.size + regular.length > maxEntries && regular.length > 0) {
    const evicted = regular.shift()!;
    const monthStart = evicted.day <= 0 ? 0 : ledgerMonthStart(evicted.day);
    const cp = checkpoints.get(monthStart) ?? {
      monthStart, inSilver: 0, outSilver: 0,
      treasuryInSilver: 0, treasuryOutSilver: 0,
      memoDueSilver: 0, memoTaxSilver: 0,
    };
    const cash = ledgerEntrySilver(evicted);
    if (cash > 0) cp.inSilver += cash;
    else if (cash < 0) cp.outSilver += -cash;
    if (isTreasuryLedgerEntry(evicted)) {
      if (cash > 0) cp.treasuryInSilver += cash;
      else if (cash < 0) cp.treasuryOutSilver += -cash;
    }
    const memo = ledgerMemoSilver(evicted);
    if (memo > 0 && evicted.kind === 'payroll_due') cp.memoDueSilver += memo;
    if (memo > 0 && evicted.kind === 'payroll_tax') cp.memoTaxSilver += memo;
    checkpoints.set(monthStart, cp);
    // Bounded forever: if checkpoints alone overflow, the oldest
    // month total is the one released (newest months stay exact).
    while (checkpoints.size > maxEntries) {
      const oldest = Math.min(...checkpoints.keys());
      if (oldest === monthStart) break;
      checkpoints.delete(oldest);
    }
  }
  const checkpointEntries: LedgerEntry[] = [...checkpoints.values()]
    .sort((a, b) => a.monthStart - b.monthStart)
    .map((cp) => ({
      id: `led-month-${cp.monthStart}`,
      day: cp.monthStart,
      kind: 'month_total' as LedgerKind,
      amount: 0,
      amountSilver: 0,
      monthCheckpoint: cp,
      labelAr: `مجموع شهر محفوظ — من يوم ${cp.monthStart}`,
    }));
  return [...checkpointEntries, ...regular].slice(-maxEntries);
}

export function appendGoldLedgerEntry(
  existing: LedgerEntry[],
  day: number,
  kind: LedgerKind,
  amount: number,
  labelAr: string,
  amountSilver?: number,
  memoSilver?: number
): LedgerEntry[] {
  goldLedgerSeq += 1;
  const entry: LedgerEntry = {
    id: `led-${day}-${goldLedgerSeq}`,
    day,
    kind,
    amount,
    ...(amountSilver !== undefined ? { amountSilver } : {}),
    ...(memoSilver !== undefined ? { memoSilver } : {}),
    labelAr,
  };
  return trimLedgerEntries([...existing, entry]);
}

export function formatTransferLabelAr(
  from: GoldAccount,
  to: GoldAccount,
  detail: string
): string {
  const trimmed = detail.trim();
  const route = `${ACCOUNT_LABELS_AR[from]} ← ${ACCOUNT_LABELS_AR[to]}`;
  if (trimmed.length === 0) return route;
  if (trimmed.includes('←')) return trimmed;
  return `${route} — ${trimmed}`;
}

export function createOpeningEndowmentLedger(params: {
  treasuryGold: number;
  palaceGold: number;
  bankGold: number;
  citizenGold?: number;
}): LedgerEntry[] {
  const entries: LedgerEntry[] = [];
  const t = Math.max(0, Math.floor(params.treasuryGold));
  const p = Math.max(0, Math.floor(params.palaceGold));
  const b = Math.max(0, Math.floor(params.bankGold));
  const c = Math.max(0, Math.floor(params.citizenGold ?? 0));

  if (t > 0) {
    entries.push({
      id: 'led-0-init-treasury',
      day: 0,
      kind: 'gift',
      amount: t,
      labelAr: `تأسيس ← ${ACCOUNT_LABELS_AR.treasury} — رصيد افتتاحي`,
    });
  }
  if (p > 0) {
    entries.push({
      id: 'led-0-init-palace',
      day: 0,
      kind: 'gift',
      amount: p,
      labelAr: `تأسيس ← ${ACCOUNT_LABELS_AR.palace} — وقف صندوق السوق`,
    });
  }
  if (b > 0) {
    entries.push({
      id: 'led-0-init-bank',
      day: 0,
      kind: 'gift',
      amount: b,
      labelAr: `تأسيس ← ${ACCOUNT_LABELS_AR.bank} — رأس مال تأسيسي`,
    });
  }
  if (c > 0) {
    entries.push({
      id: 'led-0-init-citizens',
      day: 0,
      kind: 'gift',
      amount: c,
      labelAr: `تأسيس ← ${ACCOUNT_LABELS_AR.citizens} — ثروة ابتدائية`,
    });
  }
  return entries;
}

function readAccountBalance(state: GoldStateSlice, account: GoldAccount): number {
  let raw = 0;
  switch (account) {
    case 'treasury':
      raw = state.gold;
      break;
    case 'citizens':
      raw = state.citizenWealth;
      break;
    case 'palace':
      raw = state.palaceOfPeople.gold;
      break;
    case 'bank':
      raw = state.peoplesBank.gold;
      break;
  }
  if (!Number.isFinite(raw)) return 0;
  return Math.max(0, Math.floor(raw));
}

export function totalWorldGold(
  state: Pick<
    GoldStateSlice,
    'gold' | 'citizenWealth' | 'palaceOfPeople' | 'peoplesBank'
  >
): number {
  const t = Number.isFinite(state.gold) ? state.gold : 0;
  const c = Number.isFinite(state.citizenWealth) ? state.citizenWealth : 0;
  const p = Number.isFinite(state.palaceOfPeople?.gold)
    ? state.palaceOfPeople.gold
    : 0;
  const b = Number.isFinite(state.peoplesBank?.gold)
    ? state.peoplesBank.gold
    : 0;
  return t + c + p + b;
}

/**
 * World value in SILVER — the conservation meter of record.
 *
 * Gold and silver are ONE money (board ruling: the gold/silver split
 * is a relabelling, never two currencies), so a conservation claim is
 * only sound in the unit that sees both faces. totalWorldGold counts
 * gold counters only and is blind to the silver purses: when an
 * inheritance settlement pays an adult heir, the sub-gold remainder
 * of his exact faraid share lands in his `wageSilver` purse (and the
 * palace keeps its own silver fraction), so up to 100 silver per
 * qualifying settlement migrates out of the gold counters while the
 * value sits, intact, in its owner's hand. On the gold meter that
 * reads as a phantom "-1 gold" leak; on this meter it reads 0 —
 * which is the truth (diagnosis: ai-team-gold-leak-report-2026-12-01;
 * the faraid distribution itself is exact in silver and untouched).
 *
 * DOUBLE-COUNT TRAPS (proven by the surgical battery — do not "fix"):
 * - inheritanceTrustsSilver is NOT added: minors' trusts are an
 *   earmark INSIDE palace custody (heldEstates x 100 + palace silver
 *   already equals them); adding it would count the same silver twice.
 * - heldEstates is NOT added: it is a custody earmark inside the
 *   palace's gold, which totalWorldGold already counts.
 * - salarySystem.unpaidSilver is NOT added: it is a liability memo
 *   (what is owed), while the cash itself never left the treasury.
 * - The King's Coin funds ARE added (S1, linked 2026-12-05 — the
 *   senior-review panel's mandatory linking item): the reserve and
 *   the salary/mission funds are real silver purses held outside
 *   every counter above, so a meter that skipped them would read
 *   every levy/conversion as a leak. kingsCoinWorldSilver counts
 *   reserve + salaryFund + missionFund exactly once; the milestone
 *   earmark is NOT added on top — it lives INSIDE the mission fund.
 */
export function totalWorldSilver(
  state: Pick<
    GoldStateSlice,
    'gold' | 'citizenWealth' | 'palaceOfPeople' | 'peoplesBank' | 'citizens'
  > & { treasurySilver?: number; kingsCoin?: KingsCoinState; worldDemand?: WorldDemandState; supplyContracts?: Array<{ escrowSilver: number }>; materialRequests?: Array<{ escrowSilver: number; status: string }> }
): number {
  const silverOf = (v: number | undefined): number =>
    typeof v === 'number' && Number.isFinite(v) ? roundToCopperStep(v) : 0;
  let total = totalWorldGold(state) * 100;
  total += silverOf(state.treasurySilver);
  total += silverOf(state.palaceOfPeople?.silver);
  total += silverOf(state.peoplesBank?.silver);
  if (state.kingsCoin) total += kingsCoinWorldSilver(state.kingsCoin);
  // Neighboring shadow kingdoms are real counterparties: their
  // treasury + citizen purses are inside the conservation boundary,
  // so export silver is a transfer, never a mint.
  if (state.worldDemand?.kingdoms) {
    for (const k of state.worldDemand.kingdoms) {
      total += silverOf(k.treasurySilver) + silverOf(k.citizenSilver);
    }
  }
  // V3.99 contract escrow is real silver held outside every purse.
  for (const c of state.supplyContracts ?? []) total += silverOf(c.escrowSilver);
  // V3.193 open material-request escrow is likewise real held silver.
  for (const r of state.materialRequests ?? []) {
    if (r.status === 'open') total += silverOf(r.escrowSilver);
  }
  if (Array.isArray(state.citizens)) {
    for (const c of state.citizens) {
      if (c) total += silverOf(c.wageSilver);
    }
  }
  return total;
}

export function transferGold<S extends GoldStateSlice>(
  state: S,
  params: TransferGoldParams
): TransferGoldResult<S> {
  const { from, to, kind, labelAr, exact = false, logNonTreasury = false } = params;

  if (from === to) {
    return { state, moved: 0, ok: false };
  }
  if (!Number.isFinite(params.amount)) {
    return { state, moved: 0, ok: false };
  }
  const requested = Math.floor(params.amount);
  if (requested <= 0) {
    return { state, moved: 0, ok: false };
  }

  let moved = 0;
  let nextCitizens: Citizen[] | undefined = state.citizens;

  const hasShares =
    Array.isArray(params.citizenShares) && params.citizenShares.length > 0;
  const hasSingleCitizen =
    !hasShares &&
    typeof params.citizenId === 'number' &&
    Number.isFinite(params.citizenId);

  if (from === 'citizens' && hasShares) {
    if (!state.citizens) {
      return { state, moved: 0, ok: false };
    }
    const citizenById = new Map<number, Citizen>();
    for (const c of state.citizens) citizenById.set(c.id, c);

    const requestedByCitizen = new Map<number, number>();
    for (const share of params.citizenShares!) {
      if (!Number.isFinite(share.amount)) continue;
      const amt = Math.floor(share.amount);
      if (amt <= 0) continue;
      if (!citizenById.has(share.citizenId)) {
        return { state, moved: 0, ok: false };
      }
      requestedByCitizen.set(
        share.citizenId,
        (requestedByCitizen.get(share.citizenId) ?? 0) + amt
      );
    }

    const totalCitizenPool = readAccountBalance(state, 'citizens');
    let remainingPool = Math.min(requested, totalCitizenPool);
    const appliedByCitizen = new Map<number, number>();
    let totalApplied = 0;

    for (const [cid, reqAmt] of requestedByCitizen.entries()) {
      if (remainingPool <= 0) break;
      const c = citizenById.get(cid)!;
      const avail = Math.max(0, Math.floor(Number.isFinite(c.wealth) ? c.wealth : 0));
      const take = Math.min(reqAmt, avail, remainingPool);
      if (take > 0) {
        appliedByCitizen.set(cid, take);
        totalApplied += take;
        remainingPool -= take;
      }
    }

    if (exact && totalApplied < requested) {
      return { state, moved: 0, ok: false };
    }
    if (totalApplied <= 0) {
      return { state, moved: 0, ok: false };
    }

    moved = totalApplied;
    // V3.162 perf: slice+replace matching indexes (duplicate ids
    // included, exactly as the old map) instead of a callback map
    // over every citizen per transfer.
    nextCitizens = state.citizens.slice();
    for (let i = 0; i < nextCitizens.length; i++) {
      const c = nextCitizens[i];
      const dec = appliedByCitizen.get(c.id);
      if (dec) nextCitizens[i] = { ...c, wealth: Math.max(0, c.wealth - dec) };
    }
  } else if (to === 'citizens' && hasShares) {
    if (!state.citizens) {
      return { state, moved: 0, ok: false };
    }
    const citizenById = new Map<number, Citizen>();
    for (const c of state.citizens) citizenById.set(c.id, c);

    const shareByCitizen = new Map<number, number>();
    let shareSum = 0;
    for (const share of params.citizenShares!) {
      if (!Number.isFinite(share.amount)) continue;
      const amt = Math.floor(share.amount);
      if (amt <= 0) continue;
      if (!citizenById.has(share.citizenId)) {
        return { state, moved: 0, ok: false };
      }
      shareByCitizen.set(
        share.citizenId,
        (shareByCitizen.get(share.citizenId) ?? 0) + amt
      );
      shareSum += amt;
    }

    const payerAvail = readAccountBalance(state, from);
    const cap = Math.min(requested, payerAvail, shareSum);
    if (exact && cap < requested) {
      return { state, moved: 0, ok: false };
    }
    if (cap <= 0) {
      return { state, moved: 0, ok: false };
    }

    let remaining = cap;
    const appliedByCitizen = new Map<number, number>();
    let totalApplied = 0;
    for (const [cid, shareAmt] of shareByCitizen.entries()) {
      if (remaining <= 0) break;
      const give = Math.min(shareAmt, remaining);
      if (give > 0) {
        appliedByCitizen.set(cid, give);
        totalApplied += give;
        remaining -= give;
      }
    }
    if (totalApplied <= 0) {
      return { state, moved: 0, ok: false };
    }

    moved = totalApplied;
    nextCitizens = state.citizens.slice();
    for (let i = 0; i < nextCitizens.length; i++) {
      const c = nextCitizens[i];
      const inc = appliedByCitizen.get(c.id);
      if (inc) nextCitizens[i] = { ...c, wealth: c.wealth + inc };
    }
  } else if ((from === 'citizens' || to === 'citizens') && hasSingleCitizen) {
    const cid = params.citizenId!;
    let targetIdx = -1;
    if (state.citizens) {
      targetIdx = state.citizens.findIndex((c) => c.id === cid);
      if (targetIdx === -1) {
        return { state, moved: 0, ok: false };
      }
    }

    let payerAvail = readAccountBalance(state, from);
    if (from === 'citizens' && state.citizens && targetIdx >= 0) {
      const cWealth = state.citizens[targetIdx].wealth;
      const safeCWealth = Number.isFinite(cWealth)
        ? Math.max(0, Math.floor(cWealth))
        : 0;
      payerAvail = Math.min(payerAvail, safeCWealth);
    }

    if (exact && payerAvail < requested) {
      return { state, moved: 0, ok: false };
    }
    moved = Math.min(requested, payerAvail);
    if (moved <= 0) {
      return { state, moved: 0, ok: false };
    }

    if (state.citizens && targetIdx >= 0) {
      nextCitizens = state.citizens.slice();
      const c = nextCitizens[targetIdx];
      const nextW = from === 'citizens' ? Math.max(0, c.wealth - moved) : c.wealth + moved;
      nextCitizens[targetIdx] = { ...c, wealth: nextW };
    }
  } else {
    const payerAvail = readAccountBalance(state, from);
    if (exact && payerAvail < requested) {
      return { state, moved: 0, ok: false };
    }
    moved = Math.min(requested, payerAvail);
    if (moved <= 0) {
      return { state, moved: 0, ok: false };
    }
  }

  let nextGold = state.gold;
  let nextCitizenWealth = state.citizenWealth;
  let nextPalace = state.palaceOfPeople;
  let nextBank = state.peoplesBank;

  switch (from) {
    case 'treasury':
      nextGold -= moved;
      break;
    case 'citizens':
      nextCitizenWealth -= moved;
      break;
    case 'palace':
      nextPalace = { ...nextPalace, gold: nextPalace.gold - moved };
      break;
    case 'bank':
      nextBank = { ...nextBank, gold: nextBank.gold - moved };
      break;
  }

  switch (to) {
    case 'treasury':
      nextGold += moved;
      break;
    case 'citizens':
      nextCitizenWealth += moved;
      break;
    case 'palace':
      nextPalace = { ...nextPalace, gold: nextPalace.gold + moved };
      break;
    case 'bank':
      nextBank = { ...nextBank, gold: nextBank.gold + moved };
      break;
  }

  const involvesTreasury = from === 'treasury' || to === 'treasury';
  let nextLedger = state.ledger;
  if (involvesTreasury) {
    const signedAmount = to === 'treasury' ? moved : -moved;
    nextLedger = appendGoldLedgerEntry(
      state.ledger,
      params.day ?? state.day,
      kind,
      signedAmount,
      formatTransferLabelAr(from, to, labelAr)
    );
  } else if (logNonTreasury) {
    nextLedger = appendGoldLedgerEntry(
      state.ledger,
      params.day ?? state.day,
      kind,
      0,
      formatTransferLabelAr(from, to, `${labelAr} (${formatGoldAmountAr(moved)})`)
    );
  }

  const nextState: S = {
    ...state,
    gold: nextGold,
    citizenWealth: nextCitizenWealth,
    palaceOfPeople: nextPalace,
    peoplesBank: nextBank,
    ledger: nextLedger,
    ...(state.citizens !== undefined ? { citizens: nextCitizens } : {}),
  };

  return { state: nextState, moved, ok: true };
}

// ---------------------------------------------------------------------------
// Silver-exact settlement (owner ruling 2026-12-08): commodity prices are
// silver with copper half-steps, so price-derived money moves in silver
// between purses {gold, silver 0..99.5}. Value is conserved to the copper:
// the payer loses exactly what the payee gains. Wages/taxes/grants stay on
// transferGold (gold-denominated); only price-derived flows use this.
// ---------------------------------------------------------------------------
export interface TransferSilverParams {
  from: GoldAccount;
  to: GoldAccount;
  amountSilver: number;
  kind: LedgerKind;
  labelAr: string;
  citizenId?: number;
  citizenShares?: ReadonlyArray<CitizenGoldShare>; // amounts in silver here
  exact?: boolean;
  logNonTreasury?: boolean;
  day?: number;
}
export interface TransferSilverResult<S extends GoldStateSlice> {
  state: S;
  movedSilver: number;
  ok: boolean;
}

function accountPurse(state: GoldStateSlice, account: GoldAccount): { gold: number; silver: number } {
  switch (account) {
    case 'treasury': return { gold: state.gold, silver: state.treasurySilver ?? 0 };
    case 'palace': return { gold: state.palaceOfPeople.gold, silver: state.palaceOfPeople.silver ?? 0 };
    case 'bank': return { gold: state.peoplesBank.gold, silver: state.peoplesBank.silver ?? 0 };
    case 'citizens': return { gold: state.citizenWealth, silver: 0 };
  }
}

export function transferSilverExact<S extends GoldStateSlice>(
  state: S,
  params: TransferSilverParams
): TransferSilverResult<S> {
  const { from, to, kind, labelAr, exact = false, logNonTreasury = false } = params;
  if (from === to || !Number.isFinite(params.amountSilver)) return { state, movedSilver: 0, ok: false };
  const requested = roundToCopperStep(params.amountSilver);
  if (requested <= 0) return { state, movedSilver: 0, ok: false };

  const rawShares = Array.isArray(params.citizenShares) && params.citizenShares.length > 0
    ? params.citizenShares : null;
  // Aggregate duplicate ids and drop non-positive/non-finite legs:
  // the conservation primitive must not mint on malformed input.
  const shares = rawShares
    ? Array.from(
        rawShares.reduce((m, x) => {
          const amt = roundToCopperStep(x.amount);
          if (Number.isFinite(amt) && amt > 0) m.set(x.citizenId, (m.get(x.citizenId) ?? 0) + amt);
          return m;
        }, new Map<number, number>()),
        ([citizenId, amount]) => ({ citizenId, amount })
      )
    : null;
  const shareSum = shares ? shares.reduce((a, x) => a + x.amount, 0) : requested;
  const singleId = !shares && typeof params.citizenId === 'number' ? params.citizenId : null;
  if ((from === 'citizens' || to === 'citizens') && !shares && singleId === null) {
    return { state, movedSilver: 0, ok: false };
  }
  if ((from === 'citizens' || to === 'citizens') && !state.citizens) {
    return { state, movedSilver: 0, ok: false };
  }

  // Payer availability in silver.
  let payerAvail: number;
  if (from === 'citizens') {
    const ids = shares ? shares.map((x) => x.citizenId) : [singleId!];
    payerAvail = 0;
    for (const id of ids) {
      const c = state.citizens!.find((x) => x.id === id);
      if (!c) return { state, movedSilver: 0, ok: false };
      const cap = shares
        ? roundToCopperStep(shares.filter((x) => x.citizenId === id).reduce((a, x) => a + x.amount, 0))
        : requested;
      payerAvail += Math.min(cap, purseValueSilver({ gold: c.wealth, silver: c.wageSilver ?? 0 }));
    }
  } else {
    payerAvail = purseValueSilver(accountPurse(state, from));
  }
  if (exact && (payerAvail < requested || shareSum < requested)) return { state, movedSilver: 0, ok: false };
  const moved = Math.min(requested, payerAvail, shareSum);
  if (moved <= 0) return { state, movedSilver: 0, ok: false };

  let nextCitizens = state.citizens;
  let citizenWealthDelta = 0;
  const applyCitizen = (id: number, deltaSilver: number) => {
    // V3.162 perf: slice+replace every matching index (forged
    // duplicate ids keep the old map semantics exactly); untouched
    // citizens keep identity, input array is never written.
    const next = (nextCitizens ?? []).slice();
    for (let i = 0; i < next.length; i++) {
      const c = next[i];
      if (c.id !== id) continue;
      const purse = purseAdd({ gold: c.wealth, silver: c.wageSilver ?? 0 }, deltaSilver);
      citizenWealthDelta += purse.gold - c.wealth;
      next[i] = { ...c, wealth: purse.gold, wageSilver: purse.silver };
    }
    nextCitizens = next;
  };
  if (from === 'citizens') {
    let remaining = moved;
    const legs = shares
      ? shares.map((x) => ({ id: x.citizenId, amt: roundToCopperStep(x.amount) }))
      : [{ id: singleId!, amt: moved }];
    for (const leg of legs) {
      if (remaining <= 0) break;
      const c = (nextCitizens ?? []).find((x) => x.id === leg.id)!;
      const take = Math.min(leg.amt, remaining, purseValueSilver({ gold: c.wealth, silver: c.wageSilver ?? 0 }));
      if (take > 0) { applyCitizen(leg.id, -take); remaining -= take; }
    }
  }
  if (to === 'citizens') {
    const legs = shares
      ? shares.map((x) => ({ id: x.citizenId, amt: roundToCopperStep(x.amount) }))
      : [{ id: singleId!, amt: moved }];
    let remaining = moved;
    for (const leg of legs) {
      if (remaining <= 0) break;
      const give = Math.min(leg.amt, remaining);
      if (give > 0) { applyCitizen(leg.id, give); remaining -= give; }
    }
  }

  let nextGold = state.gold;
  let nextTreasurySilver = state.treasurySilver ?? 0;
  let nextPalace = state.palaceOfPeople;
  let nextBank = state.peoplesBank;
  const applyAccount = (account: GoldAccount, deltaSilver: number) => {
    if (account === 'citizens') return;
    const purse = purseAdd(accountPurse(
      { ...state, gold: nextGold, treasurySilver: nextTreasurySilver, palaceOfPeople: nextPalace, peoplesBank: nextBank },
      account), deltaSilver);
    if (account === 'treasury') { nextGold = purse.gold; nextTreasurySilver = purse.silver; }
    if (account === 'palace') nextPalace = { ...nextPalace, gold: purse.gold, silver: purse.silver };
    if (account === 'bank') nextBank = { ...nextBank, gold: purse.gold, silver: purse.silver };
  };
  applyAccount(from, -moved);
  applyAccount(to, moved);

  const involvesTreasury = from === 'treasury' || to === 'treasury';
  let nextLedger = state.ledger;
  if (involvesTreasury) {
    const signed = (to === 'treasury' ? moved : -moved) / SILVER_PER_GOLD;
    nextLedger = appendGoldLedgerEntry(state.ledger, params.day ?? state.day, kind, signed,
      formatTransferLabelAr(from, to, `${labelAr} (${formatSilverAr(moved)})`),
      to === 'treasury' ? moved : -moved);
  } else if (logNonTreasury) {
    nextLedger = appendGoldLedgerEntry(state.ledger, params.day ?? state.day, kind, 0,
      formatTransferLabelAr(from, to, `${labelAr} (${formatSilverAr(moved)})`));
  }

  return {
    state: {
      ...state,
      gold: nextGold,
      treasurySilver: nextTreasurySilver,
      citizenWealth: state.citizenWealth + citizenWealthDelta,
      palaceOfPeople: nextPalace,
      peoplesBank: nextBank,
      ledger: nextLedger,
      ...(state.citizens !== undefined ? { citizens: nextCitizens } : {}),
    },
    movedSilver: moved,
    ok: true,
  };
}

/** V3.203 (Instinct proved): citizen-to-citizen sale legs used raw
 * purseAdd, whose floor truncates an overdraft on the payer side
 * only — empty payer + 5-silver price credited the payee 5 silver
 * from nothing. This exact primitive moves only what the payer
 * actually holds (copper step), reports movedSilver, and never
 * mints: total citizen silver is invariant. Callers that need the
 * full price must check movedSilver === requested. */
export function transferCitizenToCitizenExact<S extends GoldStateSlice>(
  state: S, fromId: number, toId: number, amountSilver: number,
): { state: S; movedSilver: number; ok: boolean } {
  const requested = roundToCopperStep(amountSilver);
  if (fromId === toId || !Number.isFinite(requested) || requested <= 0 || !state.citizens) {
    return { state, movedSilver: 0, ok: false };
  }
  const payer = state.citizens.find((c) => c.id === fromId);
  const payee = state.citizens.find((c) => c.id === toId);
  if (!payer || !payee) return { state, movedSilver: 0, ok: false };
  const moved = Math.min(requested,
    purseValueSilver({ gold: payer.wealth, silver: payer.wageSilver ?? 0 }));
  if (moved <= 0) return { state, movedSilver: 0, ok: false };
  let wealthDelta = 0;
  const citizens = state.citizens.map((c) => {
    if (c.id !== fromId && c.id !== toId) return c;
    const purse = purseAdd({ gold: c.wealth, silver: c.wageSilver ?? 0 },
      c.id === fromId ? -moved : moved);
    wealthDelta += purse.gold - c.wealth;
    return { ...c, wealth: purse.gold, wageSilver: purse.silver };
  });
  return {
    state: { ...state, citizens, citizenWealth: state.citizenWealth + wealthDelta },
    movedSilver: moved, ok: moved === requested,
  };
}
