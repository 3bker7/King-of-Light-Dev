// ── Chain Step 3 (B29): the AssetShare ledger & share trading ──────
//
// Indivisible estate assets (a private business plot, the family
// home) are no longer handed whole to one adult or liquidated by
// the palace: they vest in ALL faraid heirs as exact fractional
// shares (AssetShareRecord, fractions always summing to exactly 1).
// The manager (وكيل) operates a business asset — he is the cube's
// privateOwnerId so labor, ads and taxes keep working — but he owns
// only his own entry. Shares are tradable: a sale is an instant spot
// contract at a declared silver price, bound by شفعة — co-heirs may
// buy at the same price until the end of the offer's creation month
// before any outsider may, and while a home carries the protected
// residence right (Halal Committee ruling, file 3, 2026-11-30) its
// shares trade between co-heirs ONLY, every buyer taking his share
// with the right standing. Accumulating 100% restores sole
// ownership and the record collapses (unless a residence right
// still stands on the home — the record then stays as the ledger
// the right binds).
//
// Money moves citizen -> citizen through the purse (wealth gold +
// wageSilver fraction) at exact silver value: nothing is minted,
// nothing is skimmed, no fee exists.

import type {
  AssetShareRecord,
  Citizen,
  Cube,
  DeceasedRecord,
  DepartureRecord,
  LedgerEntry,
  PrivateAd,
  ResidenceRight,
  ShareOffer,
} from './types';
import { frac, fAdd, fSub, fCmp, FRAC_ZERO, FRAC_ONE, type Frac } from './faraid';
import { formatSilverAr, purseValueSilver } from './silver';
import { MIN_WORK_SEEKING_AGE_YEARS, ageYears } from './citizens';
import { cleanCitizenName } from './names';
import { STRINGS } from './strings';

export const INHERITANCE_ADULT_AGE = 18;

export const MAX_ASSET_SHARE_RECORDS = 500;
export const MAX_SHARE_OFFERS = 200;

export function shareOf(record: AssetShareRecord, citizenId: number): Frac {
  const e = record.shares.find((s) => s.citizenId === citizenId);
  return e ? frac(e.num, e.den) : FRAC_ZERO;
}

/** The Bayt al-Mal (palace) fraction of an asset — 0 for records
 *  written before the field existed. */
export function palaceShareOf(record: AssetShareRecord): Frac {
  return frac(record.palaceNum ?? 0, record.palaceDen ?? 1);
}

export function sharesSumToOne(record: AssetShareRecord): boolean {
  const total = record.shares.reduce(
    (acc, s) => fAdd(acc, frac(s.num, s.den)),
    palaceShareOf(record)
  );
  return total.n === 1 && total.d === 1;
}

/** Add (or subtract, with a negative fraction) a citizen's entry,
 *  keeping entries merged, reduced and zero-free. Mutates the
 *  record's shares array. */
export function adjustShare(record: AssetShareRecord, citizenId: number, delta: Frac): void {
  const idx = record.shares.findIndex((s) => s.citizenId === citizenId);
  const current = idx >= 0 ? frac(record.shares[idx].num, record.shares[idx].den) : FRAC_ZERO;
  const next = fAdd(current, delta);
  if (next.n <= 0) {
    if (idx >= 0) record.shares.splice(idx, 1);
    return;
  }
  const entry = { citizenId, num: next.n, den: next.d };
  if (idx >= 0) record.shares[idx] = entry;
  else record.shares.push(entry);
}

/**
 * A shareholder died: his fraction redistributes by HIS OWN estate —
 * his faraid heirs take their fractions of it, and his estate's
 * Bayt al-Mal fraction joins the record's palace fraction (exact
 * rational arithmetic — the record still sums to exactly 1
 * afterwards). Returns the updated record, or null when the palace
 * reaches 1/1 (no citizen entries remain: full reversion — the
 * caller releases the asset and deletes the record).
 */
export function redistributeShareOnDeath(
  record: AssetShareRecord,
  deceasedId: number,
  heirs: { id: number; num: number; den: number }[],
  baytFrac: Frac = FRAC_ZERO
): AssetShareRecord | null {
  const held = shareOf(record, deceasedId);
  if (held.n === 0) return record;
  const next: AssetShareRecord = {
    ...record,
    shares: record.shares
      .filter((s) => s.citizenId !== deceasedId)
      .map((s) => ({ ...s })),
  };
  for (const h of heirs) {
    const part = frac(held.n * h.num, held.d * h.den);
    adjustShare(next, h.id, part);
  }
  if (baytFrac.n > 0) {
    const palacePart = frac(held.n * baytFrac.n, held.d * baytFrac.d);
    const palace = fAdd(palaceShareOf(next), palacePart);
    next.palaceNum = palace.n;
    next.palaceDen = palace.d;
  }
  if (record.managerId === deceasedId) next.managerId = null;
  if (next.shares.length === 0) return null; // palace holds 1/1
  return next;
}

/**
 * Choose the managing agent (وكيل) of a shared business asset: the
 * highest-scored ADULT shareholder (the scorer is the inheritance
 * heir-choice score, injected to keep this module cycle-free).
 * Returns null when no shareholder is an adult — the palace then
 * administers the asset and the business pauses.
 */
export function pickShareManager(
  record: AssetShareRecord,
  citizensById: Map<number, Citizen>,
  score: (c: Citizen) => number,
  totalMonths: number
): number | null {
  let best: Citizen | null = null;
  let bestScore = -Infinity;
  for (const s of record.shares) {
    const c = citizensById.get(s.citizenId);
    if (!c || ageYears(c, totalMonths) < INHERITANCE_ADULT_AGE) continue;
    const sc = score(c);
    if (sc > bestScore || (sc === bestScore && best !== null && c.id < best.id)) {
      best = c;
      bestScore = sc;
    }
  }
  return best ? best.id : null;
}

/**
 * The manager-choice score for AssetShare وكيل
 * selection (B29): the heir-choice rule applied
 * to ANY shareholder, from real fields only.
 * Lives here so every succession path — death,
 * emigration, monthly maintenance — scores by
 * the one law; inheritance re-exports it.
 */
export function shareManagerScore(
  c: Citizen,
  totalMonths: number,
  workingIds?: ReadonlySet<number>
): number {
  const age = ageYears(c, totalMonths);
  let score = 0;
  if (age >= INHERITANCE_ADULT_AGE) score += 1000;
  score += Math.floor(c.attrs?.intelligence ?? 0);
  score += Math.floor((c.attrs?.social ?? 0) / 2);
  score += Math.max(0, Math.floor(c.opinionOfKing ?? 0));
  // V3.618: the employed bonus reads standing
  // workplaces only when the caller knows the
  // cubes (every real caller does) — a seat in
  // a degraded stopped building produces
  // nothing and is paid no wage, so it earns
  // no bonus, like V3.611-V3.617.
  const employed = workingIds
    ? workingIds.has(c.id)
    : c.jobCubeId !== null && c.jobCubeId !== undefined;
  if (employed) score += 10;
  score += Math.floor(age / 2);
  return score;
}

// ── The protected residence right (Halal Committee, file 3) ────────

// V3.735: the right protects residents of a standing house
// (either slot; a degraded house keeps its residents, V3.702
// law). Holders alone on a plot with no house — an old save
// whose last house was demolished before V3.699 refused it —
// are no right at all: the plot must not stay unpledgeable,
// its shares unsellable, or named «حق سكن محمي» over a farm.
export function cubeHasResidenceRight(cube: Cube): boolean {
  const r = cube.residenceRight;
  if (!r || (r.widowId === null && r.minorIds.length === 0)) return false;
  return cube.themeId === 'house' || cube.secondThemeId === 'house';
}

/**
 * Monthly lapse maintenance: a widow's protection ends on her death,
 * remarriage or voluntary departure from the home; a minor's ends
 * at 18, death or departure. Returns NEW cubes (inputs untouched)
 * plus the ids of cubes whose right fully lapsed this pass.
 */
export function refreshResidenceRights(
  cubes: Cube[],
  citizens: Citizen[],
  totalMonths: number
): { cubes: Cube[]; lapsedCubeIds: number[] } {
  const byId = new Map(citizens.map((c) => [c.id, c]));
  const lapsedCubeIds: number[] = [];
  const next = cubes.map((cube) => {
    const r = cube.residenceRight;
    if (!r) return cube;
    // V3.735: no house on the plot, no residence to protect —
    // lapse and clear instead of keeping the right alive on a
    // stale home record naming a farm/empty plot.
    if (cube.themeId !== 'house' && cube.secondThemeId !== 'house') {
      lapsedCubeIds.push(cube.id);
      return { ...cube, residenceRight: null };
    }
    let widowId = r.widowId;
    if (widowId !== null) {
      const w = byId.get(widowId);
      if (
        !w ||
        w.homeCubeId !== cube.id ||
        // V3.752: remarriage means a living spouse (V3.743 law) —
        // a stale spouseId is not a new marriage and must not
        // strip the widow's protected residence right.
        // V3.761: a self spouseId is no marriage either (V3.753
        // law) — her own id in the living set is not a husband.
        (w.spouseId !== null && w.spouseId !== w.id && byId.has(w.spouseId) && w.spouseId !== r.deceasedId)
      ) {
        widowId = null;
      }
    }
    const minorIds = r.minorIds.filter((id) => {
      const m = byId.get(id);
      return !!m && ageYears(m, totalMonths) < INHERITANCE_ADULT_AGE && m.homeCubeId === cube.id;
    });
    if (widowId === null && minorIds.length === 0) {
      lapsedCubeIds.push(cube.id);
      return { ...cube, residenceRight: null };
    }
    if (widowId !== r.widowId || minorIds.length !== r.minorIds.length) {
      return { ...cube, residenceRight: { ...r, widowId, minorIds } };
    }
    return cube;
  });
  return { cubes: next, lapsedCubeIds };
}

export function sanitizeResidenceRight(
  raw: unknown,
  citizensById: Map<number, Citizen>,
  totalMonths: number
): ResidenceRight | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<ResidenceRight>;
  const deceasedId =
    typeof r.deceasedId === 'number' && Number.isFinite(r.deceasedId)
      ? Math.trunc(r.deceasedId)
      : 0;
  let widowId: number | null = null;
  if (typeof r.widowId === 'number' && citizensById.has(r.widowId)) {
    widowId = Math.trunc(r.widowId);
  }
  const minorIds: number[] = [];
  if (Array.isArray(r.minorIds)) {
    for (const v of r.minorIds) {
      if (typeof v !== 'number' || !Number.isFinite(v)) continue;
      const c = citizensById.get(Math.trunc(v));
      if (c && ageYears(c, totalMonths) < INHERITANCE_ADULT_AGE && !minorIds.includes(c.id)) {
        minorIds.push(c.id);
      }
    }
  }
  if (widowId === null && minorIds.length === 0) return null;
  return {
    deceasedId,
    widowId,
    minorIds,
    sinceMonth:
      typeof r.sinceMonth === 'number' && Number.isFinite(r.sinceMonth)
        ? Math.max(0, Math.trunc(r.sinceMonth))
        : 0,
  };
}

// ── Hydrate sanitizers ──────────────────────────────────────────────

export function sanitizeAssetSharesOnHydrate(
  raw: unknown,
  validCubeIds: Set<number>,
  citizensById: Map<number, Citizen>,
  totalMonths: number,
  eternalRecord?: readonly DeceasedRecord[],
  departureRecord?: readonly DepartureRecord[]
): AssetShareRecord[] {
  if (!Array.isArray(raw)) return [];
  // V3.2260: heal pre-stamp records — while the origin
  // still sits in the eternal record its name is known,
  // so stamp it before the eternal trim (last 1000) can
  // drop it and the card falls to honest unknown for
  // good. Only well-formed entries count (the monthly
  // caller passes its record unsanitized); first valid
  // entry per citizen wins, mirroring the eternal
  // sanitizer. Display only, like the stamp itself.
  const eternalNameById = new Map<number, string>();
  if (Array.isArray(eternalRecord)) {
    for (const entry of eternalRecord) {
      if (!entry || typeof entry !== 'object') continue;
      const cid =
        typeof entry.citizenId === 'number' &&
        Number.isFinite(entry.citizenId)
          ? Math.trunc(entry.citizenId)
          : -1;
      if (cid < 1 || eternalNameById.has(cid)) continue;
      if (
        typeof entry.name !== 'string' ||
        entry.name.trim().length === 0
      ) continue;
      const name = cleanCitizenName(
        entry.name.trim()).slice(0, 64);
      if (name) eternalNameById.set(cid, name);
    }
  }
  // V3.2269: a shareholder who emigrated inside the
  // session is absent from the living registry at
  // this boundary, but his departure is recorded.
  // His fraction folds into Bayt al-Mal (mirroring
  // his land reverting to the crown and a heirless
  // death's fraction joining the palace) instead of
  // dropping the whole record and the living
  // partners' ledger with it. Only well-formed
  // departure entries prove it; an unproven absent
  // id still drops the record (anti-forgery D4).
  const departedIds = new Set<number>();
  if (Array.isArray(departureRecord)) {
    for (const entry of departureRecord) {
      if (!entry || typeof entry !== 'object') continue;
      const cid =
        typeof entry.citizenId === 'number' &&
        Number.isFinite(entry.citizenId)
          ? Math.trunc(entry.citizenId)
          : -1;
      if (cid < 1) continue;
      if (
        typeof entry.name !== 'string' ||
        entry.name.trim().length === 0
      ) continue;
      departedIds.add(cid);
    }
  }
  const out: AssetShareRecord[] = [];
  const seenCubes = new Set<number>();
  for (const item of raw) {
    if (out.length >= MAX_ASSET_SHARE_RECORDS) break;
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<AssetShareRecord>;
    const cubeId =
      typeof rec.cubeId === 'number' && Number.isFinite(rec.cubeId)
        ? Math.trunc(rec.cubeId)
        : -1;
    if (cubeId < 0 || !validCubeIds.has(cubeId) || seenCubes.has(cubeId)) continue;
    if (!Array.isArray(rec.shares)) continue;
    // Merge duplicate entries per citizen in exact arithmetic.
    const merged = new Map<number, Frac>();
    let absentFrac = FRAC_ZERO;
    let valid = true;
    for (const s of rec.shares) {
      if (!s || typeof s !== 'object') { valid = false; break; }
      const e = s as { citizenId?: unknown; num?: unknown; den?: unknown };
      if (
        typeof e.citizenId !== 'number' || !Number.isFinite(e.citizenId) ||
        typeof e.num !== 'number' || !Number.isFinite(e.num) ||
        typeof e.den !== 'number' || !Number.isFinite(e.den)
      ) { valid = false; break; }
      const cid = Math.trunc(e.citizenId);
      const f = frac(Math.trunc(e.num), Math.trunc(e.den));
      if (f.n <= 0 || fCmp(f, FRAC_ONE) > 0) { valid = false; break; }
      if (!citizensById.has(cid)) {
        // Proven departed: fold to Bayt al-Mal below.
        // Unproven absent: corrupt/forged, drop whole.
        if (!departedIds.has(cid)) { valid = false; break; }
        absentFrac = fAdd(absentFrac, f);
        continue;
      }
      merged.set(cid, fAdd(merged.get(cid) ?? FRAC_ZERO, f));
    }
    const palaceFrac = frac(
      typeof rec.palaceNum === 'number' && Number.isFinite(rec.palaceNum)
        ? Math.trunc(rec.palaceNum)
        : 0,
      typeof rec.palaceDen === 'number' && Number.isFinite(rec.palaceDen)
        ? Math.trunc(rec.palaceDen)
        : 1
    );
    // No living shareholder left: full reversion —
    // the record dies, mirroring redistributeShareOnDeath.
    if (!valid || merged.size === 0) continue;
    if (palaceFrac.n < 0 || fCmp(palaceFrac, FRAC_ONE) > 0) continue;
    const total = [...merged.values()].reduce(
      (a, f) => fAdd(a, f),
      fAdd(palaceFrac, absentFrac)
    );
    // A record whose fractions (citizens + Bayt al-Mal) do not sum to
    // exactly 1 is corrupt — it is dropped whole rather than silently
    // rescaled (rescaling would fabricate ownership). The asset
    // falls back to its cube state; ownership of a business plot
    // stays with its recorded operator until a future settlement
    // rebuilds the ledger.
    if (total.n !== 1 || total.d !== 1) continue;
    const finalPalaceFrac = fAdd(palaceFrac, absentFrac);
    const managerCitizen =
      typeof rec.managerId === 'number' && Number.isFinite(rec.managerId)
        ? citizensById.get(Math.trunc(rec.managerId))
        : undefined;
    const managerId =
      managerCitizen && merged.has(managerCitizen.id) &&
      ageYears(managerCitizen, totalMonths) >= INHERITANCE_ADULT_AGE
        ? managerCitizen.id
        : null;
    seenCubes.add(cubeId);
    const originCitizenId =
      typeof rec.originCitizenId === 'number' && Number.isFinite(rec.originCitizenId)
        ? Math.trunc(rec.originCitizenId)
        : 0;
    // V3.2259: keep the stamped origin name only as a
    // clean, capped citizen name — blank or non-string
    // drops to undefined and the panel reads the honest
    // unknown; display only, it moves no share or right.
    // V3.2260: a retained eternal entry outranks the
    // stamp — it heals pre-stamp records and corrects
    // a forged label with the recorded truth.
    const stampedName =
      typeof rec.originName === 'string' &&
      rec.originName.trim().length > 0
        ? cleanCitizenName(rec.originName.trim()).slice(0, 64)
        : undefined;
    const originName =
      eternalNameById.get(originCitizenId) ?? stampedName;
    out.push({
      cubeId,
      originCitizenId,
      ...(originName ? { originName } : {}),
      managerId,
      shares: [...merged.entries()].map(([citizenId, f]) => ({
        citizenId,
        num: f.n,
        den: f.d,
      })),
      palaceNum: finalPalaceFrac.n,
      palaceDen: finalPalaceFrac.d,
      createdMonth:
        typeof rec.createdMonth === 'number' && Number.isFinite(rec.createdMonth)
          ? Math.max(0, Math.trunc(rec.createdMonth))
          : 0,
    });
  }
  return out;
}

export function sanitizeShareOffersOnHydrate(
  raw: unknown,
  validCubeIds: Set<number>,
  citizensById: Map<number, Citizen>,
  assetShares?: readonly AssetShareRecord[]
): ShareOffer[] {
  if (!Array.isArray(raw)) return [];
  // V3.2270: an offer is only as alive as its
  // record. When the sanitized ledger is supplied
  // (all three boundaries pass it), an offer whose
  // record died at this same boundary — corrupt
  // sum, unproven absent partner, all-absent
  // collapse — dies with it instead of surviving
  // as a zombie card whose accept can only fail.
  // The seller must still hold the offered fraction
  // across his open offers, the same commitment
  // law createShareOffer enforces. Malformed
  // records back nothing.
  const heldByCube = new Map<number, Map<number, Frac>>();
  if (Array.isArray(assetShares)) {
    for (const rec of assetShares) {
      if (!rec || typeof rec !== 'object') continue;
      const cubeId =
        typeof rec.cubeId === 'number' && Number.isFinite(rec.cubeId)
          ? Math.trunc(rec.cubeId)
          : -1;
      if (cubeId < 0 || heldByCube.has(cubeId)) continue;
      if (!Array.isArray(rec.shares)) continue;
      const held = new Map<number, Frac>();
      let valid = true;
      for (const s of rec.shares) {
        if (!s || typeof s !== 'object') { valid = false; break; }
        if (
          typeof s.citizenId !== 'number' || !Number.isFinite(s.citizenId) ||
          typeof s.num !== 'number' || !Number.isFinite(s.num) ||
          typeof s.den !== 'number' || !Number.isFinite(s.den)
        ) { valid = false; break; }
        const f = frac(Math.trunc(s.num), Math.trunc(s.den));
        if (f.n <= 0 || fCmp(f, FRAC_ONE) > 0) { valid = false; break; }
        const cid = Math.trunc(s.citizenId);
        held.set(cid, fAdd(held.get(cid) ?? FRAC_ZERO, f));
      }
      if (valid && held.size > 0) heldByCube.set(cubeId, held);
    }
  }
  const committed = new Map<string, Frac>();
  const out: ShareOffer[] = [];
  const seenIds = new Set<number>();
  for (const item of raw) {
    if (out.length >= MAX_SHARE_OFFERS) break;
    if (!item || typeof item !== 'object') continue;
    const o = item as Partial<ShareOffer>;
    const id = typeof o.id === 'number' && Number.isFinite(o.id) ? Math.trunc(o.id) : -1;
    const cubeId =
      typeof o.cubeId === 'number' && Number.isFinite(o.cubeId) ? Math.trunc(o.cubeId) : -1;
    const sellerId =
      typeof o.sellerId === 'number' && Number.isFinite(o.sellerId) ? Math.trunc(o.sellerId) : -1;
    const priceSilver =
      typeof o.priceSilver === 'number' && Number.isFinite(o.priceSilver)
        ? Math.trunc(o.priceSilver)
        : 0;
    if (id < 0 || seenIds.has(id)) continue;
    if (cubeId < 0 || !validCubeIds.has(cubeId)) continue;
    if (!citizensById.has(sellerId)) continue;
    if (priceSilver <= 0) continue;
    const f = frac(
      typeof o.num === 'number' && Number.isFinite(o.num) ? Math.trunc(o.num) : 0,
      typeof o.den === 'number' && Number.isFinite(o.den) ? Math.trunc(o.den) : 1
    );
    if (f.n <= 0 || fCmp(f, FRAC_ONE) > 0) continue;
    if (assetShares !== undefined) {
      const held = heldByCube.get(cubeId)?.get(sellerId);
      if (!held) continue;
      const key = `${cubeId}:${sellerId}`;
      const already = committed.get(key) ?? FRAC_ZERO;
      if (fCmp(fAdd(already, f), held) > 0) continue;
      committed.set(key, fAdd(already, f));
    }
    seenIds.add(id);
    out.push({
      id,
      cubeId,
      sellerId,
      num: f.n,
      den: f.d,
      priceSilver,
      createdMonth:
        typeof o.createdMonth === 'number' && Number.isFinite(o.createdMonth)
          ? Math.max(0, Math.trunc(o.createdMonth))
          : 0,
    });
  }
  return out;
}

// ── Trading (شُفعة + instant spot contract) ────────────────────────

export interface ShareTradingSlice {
  citizens: Citizen[];
  cubes: Cube[];
  assetShares: AssetShareRecord[];
  shareOffers: ShareOffer[];
  // V3.2285: operator succession moves the cube's ads
  // with its workers; optional so older callers that
  // never trade a diverged seat keep compiling.
  privateAds?: PrivateAd[];
}

// V3.2285: workers/ads of the old operator (diverged
// seat and/or outgoing manager) follow the new one in
// the same act; with no operator they release/delete
// honestly instead of serving a stranger. Other cubes
// are never touched.
function transferOperator(
  state: ShareTradingSlice,
  cubeId: number,
  fromIds: ReadonlyArray<number | null | undefined>,
  toId: number | null,
  month: number
): void {
  const from = new Set(
    fromIds.filter((id): id is number => typeof id === 'number'));
  from.delete(toId as number);
  if (from.size === 0) return;
  for (const c of state.citizens) {
    if (c.jobCubeId !== cubeId ||
        c.employerId === null || c.employerId === undefined ||
        !from.has(c.employerId)) continue;
    if (toId !== null) {
      c.employerId = toId;
    } else {
      c.jobCubeId = null;
      c.jobSlot = null;
      c.jobThemeId = null;
      c.employerId = null;
      if (ageYears(c, month) >= MIN_WORK_SEEKING_AGE_YEARS) {
        c.cvFiled = true;
        c.cvFiledMonth = month;
      }
    }
  }
  if (state.privateAds) {
    state.privateAds = toId !== null
      ? state.privateAds.map((ad) =>
          ad.cubeId === cubeId && from.has(ad.ownerId)
            ? { ...ad, ownerId: toId }
            : ad)
      : state.privateAds.filter(
          (ad) => !(ad.cubeId === cubeId && from.has(ad.ownerId)));
  }
}

export type ShareTradeResult =
  | { ok: true; ledgerItem: Omit<LedgerEntry, 'id' | 'day'> | null; collapsedToCitizenId?: number }
  | { ok: false; reasonAr: string };

function purseOf(c: Citizen): { gold: number; silver: number } {
  return { gold: Math.max(0, Math.trunc(c.wealth)), silver: Math.max(0, Math.round((c.wageSilver ?? 0) * 2) / 2) % 100 };
}

function setPurse(c: Citizen, valueSilver: number): void {
  const v = Math.max(0, Math.round(valueSilver * 2) / 2);
  c.wealth = Math.floor(v / 100);
  c.wageSilver = v % 100;
}

export function createShareOffer(
  state: ShareTradingSlice,
  input: {
    sellerId: number;
    cubeId: number;
    num: number;
    den: number;
    priceSilver: number;
    month: number;
    nextOfferId: number;
  }
): ShareTradeResult & { offer?: ShareOffer } {
  const seller = state.citizens.find((c) => c.id === input.sellerId);
  if (!seller) return { ok: false, reasonAr: 'البائع غير موجود' };
  if (ageYears(seller, input.month) < INHERITANCE_ADULT_AGE) {
    return { ok: false, reasonAr: 'القاصر لا يبيع أنصبة — ماله في أمانة القصر' };
  }
  const record = state.assetShares.find((r) => r.cubeId === input.cubeId);
  if (!record) return { ok: false, reasonAr: 'لا يوجد سجل أنصبة لهذا الأصل' };
  const offered = frac(input.num, input.den);
  if (offered.n <= 0 || fCmp(offered, FRAC_ONE) > 0) {
    return { ok: false, reasonAr: 'النصيب المعروض مش مظبوط' };
  }
  const priceSilver = Math.trunc(input.priceSilver);
  if (!Number.isFinite(priceSilver) || priceSilver <= 0) {
    return { ok: false, reasonAr: 'الثمن يجب أن يكون فضة موجبة معلنة' };
  }
  // The seller may not commit more than he holds across open offers.
  const held = shareOf(record, seller.id);
  const committed = state.shareOffers
    .filter((o) => o.cubeId === input.cubeId && o.sellerId === seller.id)
    .reduce((acc, o) => fAdd(acc, frac(o.num, o.den)), FRAC_ZERO);
  if (fCmp(fAdd(committed, offered), held) > 0) {
    return { ok: false, reasonAr: 'المعروض يتجاوز ما يملكه البائع فعلًا' };
  }
  const offer: ShareOffer = {
    id: input.nextOfferId,
    cubeId: input.cubeId,
    sellerId: seller.id,
    num: offered.n,
    den: offered.d,
    priceSilver,
    createdMonth: Math.max(0, Math.trunc(input.month)),
  };
  state.shareOffers.push(offer);
  return { ok: true, ledgerItem: null, offer };
}

export function cancelShareOffer(
  state: ShareTradingSlice,
  offerId: number,
  byCitizenId: number
): boolean {
  const idx = state.shareOffers.findIndex((o) => o.id === offerId);
  if (idx < 0) return false;
  if (state.shareOffers[idx].sellerId !== byCitizenId) return false;
  state.shareOffers.splice(idx, 1);
  return true;
}

export function acceptShareOffer(
  state: ShareTradingSlice,
  input: { offerId: number; buyerId: number; month: number },
  scoreManager?: (c: Citizen) => number
): ShareTradeResult {
  const offerIdx = state.shareOffers.findIndex((o) => o.id === input.offerId);
  if (offerIdx < 0) return { ok: false, reasonAr: 'العرض غير موجود' };
  const offer = state.shareOffers[offerIdx];
  const record = state.assetShares.find((r) => r.cubeId === offer.cubeId);
  if (!record) return { ok: false, reasonAr: 'سجل الأنصبة لم يعد موجودًا' };
  const buyer = state.citizens.find((c) => c.id === input.buyerId);
  const seller = state.citizens.find((c) => c.id === offer.sellerId);
  if (!buyer || !seller) return { ok: false, reasonAr: 'أحد الطرفين لم يعد حيًا' };
  if (buyer.id === seller.id) return { ok: false, reasonAr: 'لا يبيع المرء لنفسه' };
  if (ageYears(buyer, input.month) < INHERITANCE_ADULT_AGE) {
    return { ok: false, reasonAr: 'القاصر لا يشتري أنصبة' };
  }
  const offered = frac(offer.num, offer.den);
  if (fCmp(offered, shareOf(record, seller.id)) > 0) {
    // The seller no longer holds what he offered — the offer dies.
    state.shareOffers.splice(offerIdx, 1);
    return { ok: false, reasonAr: 'البائع لم يعد يملك النصيب المعروض' };
  }
  const buyerIsCoHeir = shareOf(record, buyer.id).n > 0;
  const cube = state.cubes.find((c) => c.id === offer.cubeId);
  const protectedHome = !!cube && cubeHasResidenceRight(cube);
  if (protectedHome && !buyerIsCoHeir) {
    return {
      ok: false,
      reasonAr: 'بيت محمي بحق سكنى: أنصبته لا تُباع إلا\nبين الورثة الشركاء ما دام الحق قائمًا',
    };
  }
  // Shuf'a window: until the end of the creation month, co-heirs only.
  if (Math.trunc(input.month) <= offer.createdMonth && !buyerIsCoHeir) {
    return {
      ok: false,
      reasonAr: 'حق الشفعة: العرض محجوز للورثة الشركاء حتى نهاية شهر إنشائه',
    };
  }
  const buyerValue = purseValueSilver(purseOf(buyer));
  if (buyerValue < offer.priceSilver) {
    return { ok: false, reasonAr: 'مال المشتري لا يغطي الثمن المعلن' };
  }
  // Was this asset operated as a business before the trade? (The
  // manager-succession step below may vacate the operator seat; the
  // sole-ownership collapse still needs to know the asset was run.)
  const prevSeat = cube?.privateOwnerId ?? null;
  const prevManager = record.managerId;
  const wasOperated =
    record.managerId !== null ||
    (cube !== undefined && cube.privateOwnerId !== null && cube.privateOwnerId !== undefined) ||
    state.citizens.some((c) => c.jobCubeId === offer.cubeId &&
      c.employerId !== null && c.employerId !== undefined) ||
    (state.privateAds ?? []).some((ad) => ad.cubeId === offer.cubeId);
  // Instant spot exchange: the price moves in full, the share moves
  // in full, in the same act — no credit, no deferral, no fee.
  setPurse(buyer, buyerValue - offer.priceSilver);
  setPurse(seller, purseValueSilver(purseOf(seller)) + offer.priceSilver);
  adjustShare(record, seller.id, frac(-offered.n, offered.d));
  adjustShare(record, buyer.id, offered);
  state.shareOffers.splice(offerIdx, 1);
  // A manager who sold out entirely is replaced by the remaining
  // adult shareholders' choice; with no scorer supplied, the seat
  // stays vacant until the next settlement names one.
  // V3.2285: a purchase collapsing to sole ownership
  // skips intermediate succession — with no scorer the
  // vacant step would release workers/delete ads one
  // breath before the collapse seats the sole buyer.
  const willCollapse = !protectedHome &&
    record.shares.length === 1 &&
    record.shares[0].num === record.shares[0].den;
  if (!willCollapse &&
      record.managerId === seller.id && shareOf(record, seller.id).n === 0) {
    record.managerId = scoreManager
      ? pickShareManager(
          record,
          new Map(state.citizens.map((c) => [c.id, c])),
          scoreManager,
          input.month
        )
      : null;
    if (cube) {
      // V3.2285: the seat follows the successor even
      // when it had diverged to a stranger, and the
      // cube's workers/ads follow with it.
      cube.privateOwnerId = record.managerId;
      transferOperator(state, offer.cubeId,
        [prevSeat, prevManager, seller.id],
        record.managerId, input.month);
    }
  }
  // Sole ownership restored: the record collapses — except on a
  // home still carrying a residence right (see module header).
  let collapsedToCitizenId: number | undefined;
  if (record.shares.length === 1 && record.shares[0].num === record.shares[0].den) {
    const sole = record.shares[0].citizenId;
    if (!protectedHome) {
      state.assetShares.splice(state.assetShares.indexOf(record), 1);
      // V3.2272: every remaining offer on the collapsed
      // cube dies with its record in the same act — the
      // sole owner's own standing offer otherwise
      // survives as a zombie card whose accept can only
      // fail until the next sanitize boundary (the
      // V3.2270 boundary law, applied in-session).
      for (let i = state.shareOffers.length - 1; i >= 0; i--) {
        if (state.shareOffers[i].cubeId === offer.cubeId) {
          state.shareOffers.splice(i, 1);
        }
      }
      if (cube && wasOperated) {
        cube.privateOwnerId = sole;
        // V3.2285: no record remains for monthly
        // reconciliation to heal from — workers/ads
        // land on the sole buyer in this same act.
        transferOperator(state, offer.cubeId,
          [prevSeat, prevManager, seller.id],
          sole, input.month);
      }
      collapsedToCitizenId = sole;
    } else {
      record.managerId = null;
    }
  }
  return {
    ok: true,
    collapsedToCitizenId,
    ledgerItem: {
      kind: 'trade',
      amount: Math.floor(offer.priceSilver / 100),
      // V3.1927: name the asset as the Shares panel does (building +
      // place), never the raw cube id; a missing cube is declared
      // unknown, not invented.
      labelAr: `بيع نصيب ${offered.n}/${offered.d} من ${cube
        ? `${(cube.themeId ?? cube.secondThemeId)
            ? (STRINGS.themes[cube.themeId ?? cube.secondThemeId!]?.name ?? 'مبنى')
            : 'أرض'} — ${STRINGS.inspector.cubeTitle(cube.row, cube.col)}`
        : 'أرض غير معروفة'}\nمقابل ${formatSilverAr(offer.priceSilver)} (عقد فوري)`,
    },
  };
}

/** V3.1480: why a share offer has no eligible buyer, named on the
 *  offer card instead of a silent disabled accept button. The pool
 *  is adult partners inside the shuf'a window — and, V3.2271, for
 *  as long as a residence right protects the home — otherwise
 *  every adult except the seller. Null when someone can pay. */
export function shareOfferNoBuyerLineAr(input: {
  inShufa: boolean;
  protectedHome?: boolean;
  priceSilver: number;
  adultCount: number;
  richestPurseSilver: number;
}): string | null {
  const partnersOnly = input.inShufa || !!input.protectedHome;
  const price = Math.max(0, Math.floor(input.priceSilver) || 0);
  // V3.1539: richest purse keeps its half silver, as payment does.
  const richest = Math.max(0, Math.round((input.richestPurseSilver || 0) * 2) / 2);
  if (input.adultCount > 0 && richest >= price) return null;
  if (input.adultCount <= 0) {
    return partnersOnly
      ? 'مفيش شريك بالغ غير البائع دلوقتي'
      : 'مفيش بالغ غير البائع يشتري دلوقتي';
  }
  // V3.1560: purse and price are silver totals past one gold —
  // name gold and silver like the offer card, not raw counts.
  return partnersOnly
    ? `أغنى شريك ${formatSilverAr(richest)}، الثمن ${formatSilverAr(price)}`
    : `أغنى بالغ ${formatSilverAr(richest)}، الثمن ${formatSilverAr(price)}`;
}
