import { getFirebaseServices, isOnlineWorldEnabled } from './firebase';
import {
  pickNewerKingdomShape,
  sanitizeKingdomShape,
  shapeFromGenesisKingdom,
  shapeFromPublishedCounts,
} from '../game/kingdomShape';
import { chebyshevWorldDistance } from './worldSpawn';
import {
  MAX_KINGDOM_NAME_LENGTH,
  MAX_RULER_NAME_LENGTH,
  MAX_WORLD_MAP_KINGDOMS,
  sanitizeDisplayText,
  type GoldBand,
  type WorldKingdom,
  type WorldPos,
} from './worldTypes';

/**
 * Element N2.1 & Harden N2 Privacy Contract:
 * The World Map reads ONLY these 10 summary fields from `worldKingdoms`.
 * It NEVER reads `cloudKingdoms`, exact treasury `gold`, `warehouse`, or `citizens`.
 */
export const WORLD_MAP_READ_FIELDS = [
  'uid',
  'nameAr',
  'rulerName',
  'wx',
  'wy',
  'reputation',
  'population',
  'provincesCount',
  'goldBand',
  'updatedAt',
] as const;

export const GOLD_BAND_LABELS_AR: Record<GoldBand, string> = {
  poor: 'خزينة محدودة',
  mid: 'خزينة متوسطة',
  rich: 'خزينة وفيرة',
};

function sanitizeGoldBand(raw: unknown): GoldBand {
  if (raw === 'poor' || raw === 'mid' || raw === 'rich') return raw;
  return 'mid';
}

export function parseWorldKingdomSummary(
  docId: string,
  raw: Record<string, unknown>
): WorldKingdom | null {
  if (!raw || typeof raw !== 'object') return null;
  const uid = typeof raw.uid === 'string' && raw.uid.trim().length > 0 ? raw.uid.trim() : docId;
  if (!uid) return null;

  const wx = typeof raw.wx === 'number' && Number.isFinite(raw.wx) ? Math.trunc(raw.wx) : 0;
  const wy = typeof raw.wy === 'number' && Number.isFinite(raw.wy) ? Math.trunc(raw.wy) : 0;
  const reputation =
    typeof raw.reputation === 'number' && Number.isFinite(raw.reputation)
      ? Math.max(0, Math.min(100, Math.round(raw.reputation)))
      : 50;
  const population =
    typeof raw.population === 'number' && Number.isFinite(raw.population)
      ? Math.max(0, Math.floor(raw.population))
      : 0;
  const provincesCount =
    typeof raw.provincesCount === 'number' && Number.isFinite(raw.provincesCount)
      ? Math.max(0, Math.floor(raw.provincesCount))
      : 0;
  const updatedAt =
    typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)
      ? Math.max(0, Math.floor(raw.updatedAt))
      : 0;

  return {
    uid,
    nameAr: sanitizeDisplayText(
      typeof raw.nameAr === 'string' ? raw.nameAr : null,
      'مملكة مجاورة',
      MAX_KINGDOM_NAME_LENGTH
    ),
    rulerName: sanitizeDisplayText(
      typeof raw.rulerName === 'string' ? raw.rulerName : null,
      'ملك',
      MAX_RULER_NAME_LENGTH
    ),
    wx,
    wy,
    reputation,
    population,
    provincesCount,
    goldBand: sanitizeGoldBand(raw.goldBand),
    updatedAt,
    // V3.24: real buildings/layout embedded in the registry doc
    // itself — readable in this same fetch at any distance, no
    // separate collection/rules dependency for the visit.
    // V3.34: counts-only publishes materialise his real buildings
    // instead of fake empty land before his next login.
    // V3.37: no published shape (owner on a pre-shape build) ->
    // his real genesis founding buildings + published people,
    // never empty land. Published shape replaces it completely
    // (genesis updatedAt=0 always loses to a real publish).
    shape: (() => {
      const published = raw.shape
        ? shapeFromPublishedCounts(sanitizeKingdomShape(raw.shape))
        : null;
      return published?.cells.length
        ? published
        : shapeFromGenesisKingdom(population);
    })(),
  };
}

/**
 * Pure deterministic selection of up to `maxCount` (hard-capped at 200) kingdoms
 * nearest to `myPos` by Chebyshev distance. Tie-breaks by uid ASC.
 */
export function selectNearestKingdoms(
  kingdoms: readonly WorldKingdom[],
  myPos: WorldPos,
  maxCount = MAX_WORLD_MAP_KINGDOMS,
  excludeUid?: string | null
): WorldKingdom[] {
  const cap = Math.max(
    0,
    Math.min(MAX_WORLD_MAP_KINGDOMS, Math.floor(maxCount))
  );
  if (cap === 0 || kingdoms.length === 0) return [];

  const deduped = new Map<string, WorldKingdom>();
  for (const k of kingdoms) {
    if (!k || typeof k.uid !== 'string' || !k.uid || k.uid === excludeUid) continue;
    // A stale duplicate of my own kingdom can carry another uid at my
    // exact world position; it is still me, never a nearest neighbour.
    if (excludeUid && k.wx === myPos.wx && k.wy === myPos.wy) continue;
    deduped.set(k.uid, k);
  }

  return Array.from(deduped.values())
    .sort((a, b) => {
      const da = chebyshevWorldDistance(a, myPos);
      const db = chebyshevWorldDistance(b, myPos);
      if (da !== db) return da - db;
      return a.uid.localeCompare(b.uid);
    })
    .slice(0, cap);
}

/**
 * Fetches up to 200 nearest kingdoms from `worldKingdoms` only.
 * Local mode (`firebaseConfig = null`): returns [] immediately with zero network calls.
 */
export async function fetchWorldKingdomsNearest(
  myPos: WorldPos,
  maxCount = MAX_WORLD_MAP_KINGDOMS
): Promise<WorldKingdom[]> {
  if (!isOnlineWorldEnabled()) return [];
  const services = await getFirebaseServices();
  if (!services) return [];

  const { collection, getDocs, limit, query } = await import('firebase/firestore');
  const cap = Math.max(
    1,
    Math.min(MAX_WORLD_MAP_KINGDOMS, Math.floor(maxCount))
  );
  // Read bounded window from `worldKingdoms` summaries only (never `cloudKingdoms`).
  const q = query(
    collection(services.db, 'worldKingdoms'),
    limit(Math.max(cap * 2, 400))
  );
  const snap = await getDocs(q);

  const parsed: WorldKingdom[] = [];
  snap.forEach((docSnap) => {
    const item = parseWorldKingdomSummary(
      docSnap.id,
      docSnap.data() as Record<string, unknown>
    );
    if (item) parsed.push(item);
  });

  const nearest = selectNearestKingdoms(parsed, myPos, cap);
  // V3.24: embedded shape (parsed above) is the primary source.
  // Legacy kingdomShapes docs fill only kingdoms still missing a
  // shape, nearest first, bounded reads — never a distance-2 gate
  // that left a searched/visited brother as a white castle.
  const missing = nearest.filter((k) => !k.shape?.cells.length).slice(0, 24);
  if (missing.length) {
    try {
      const { doc, getDoc } = await import('firebase/firestore');
      await Promise.all(missing.map(async (k) => {
        try {
          const snap = await getDoc(doc(services.db, 'kingdomShapes', k.uid));
          if (snap.exists()) {
            k.shape = pickNewerKingdomShape(k.shape, sanitizeKingdomShape(snap.data()));
          }
        } catch { /* shape stays null */ }
      }));
    } catch { /* shapes are best-effort */ }
  }
  return nearest;
}

/** V3.24/V3.34: fetch one kingdom's real shape on visit, any
 *  distance: BOTH embedded registry shape and legacy kingdomShapes
 *  doc, newest real layout wins; published counts materialise his
 *  real buildings before his next login. Never fake empty land
 *  while published data exists. */
export async function fetchKingdomShape(uid: string) {
  if (!isOnlineWorldEnabled() || !uid) return null;
  const services = await getFirebaseServices();
  if (!services) return null;
  try {
    const { doc, getDoc } = await import('firebase/firestore');
    // V3.35: allSettled — one source rejecting (rules/offline) must
    // never discard the other source's real buildings.
    const [reg, legacy] = await Promise.allSettled([
      getDoc(doc(services.db, 'worldKingdoms', uid)),
      getDoc(doc(services.db, 'kingdomShapes', uid)),
    ]);
    const embedded = reg.status === 'fulfilled' && reg.value.exists()
      ? sanitizeKingdomShape((reg.value.data() as Record<string, unknown>).shape)
      : null;
    const legacyShape = legacy.status === 'fulfilled' && legacy.value.exists()
      ? sanitizeKingdomShape(legacy.value.data()) : null;
    return pickNewerKingdomShape(embedded, legacyShape);
  } catch { /* visit falls back honestly */ }
  return null;
}

/**
 * V3.36: merge a neighbour refresh into the current list WITHOUT
 * wiping shapes already fetched (e.g. merged on visit from the
 * legacy kingdomShapes doc). The per-minute refresh used to
 * replace the list wholesale; when the embedded registry shape
 * was absent, Mohamed's buildings vanished and the visit showed
 * empty land. Newest real shape per kingdom always wins.
 */
export function mergeWorldKingdoms(
  prev: readonly WorldKingdom[],
  next: readonly WorldKingdom[]
): WorldKingdom[] {
  const prevByUid = new Map(prev.map((k) => [k.uid, k]));
  return next.map((k) => {
    const old = prevByUid.get(k.uid);
    if (!old?.shape?.cells.length) return k;
    return { ...k, shape: pickNewerKingdomShape(old.shape, k.shape) };
  });
}

/**
 * V3.36: insert/refresh the visited kingdom with its fetched
 * shape even when it is absent from the current nearest list,
 * so the renderer always receives his real buildings.
 */
export function upsertWorldKingdomShape(
  prev: readonly WorldKingdom[],
  kingdom: WorldKingdom,
  shape: WorldKingdom['shape']
): WorldKingdom[] {
  const mergedShape = pickNewerKingdomShape(
    prev.find((k) => k.uid === kingdom.uid)?.shape ?? kingdom.shape,
    shape
  );
  if (!prev.some((k) => k.uid === kingdom.uid)) {
    return [...prev, { ...kingdom, shape: mergedShape }];
  }
  return prev.map((k) => (k.uid === kingdom.uid ? { ...k, shape: mergedShape } : k));
}
