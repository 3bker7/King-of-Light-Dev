import {
  sanitizeCitizenSnapshot,
  VISA_FEE_GOLD,
} from '../game/visas';
import { sanitizeCitizenOrigin } from '../game/citizenOrigin';
import {
  clampSharedVisaWealth,
  MAX_SHARED_VISA_CARRIED_WEALTH,
  sharedVisaWealthAllowed,
} from './auditSecurity';
import { getFirebaseServices, isOnlineWorldEnabled } from './firebase';
import { encodePalaceMoney, palaceSilver } from './marketCurrency';
import {
  MAX_KINGDOM_NAME_LENGTH,
  sanitizeDisplayText,
  type CitizenSnapshot,
  type VisaApplication,
} from './worldTypes';

/**
 * V3.351: candidate Firestore rules in this repo accept ONE
 * optional documented-origin map inside the stored visa snapshot
 * (visaOriginOk in firestore.rules), but those rules are NOT
 * published yet — the published rules whitelist the snapshot keys
 * exactly and would reject a stored origin, breaking shared
 * visas. Until Ahmed publishes the candidate, this stays false
 * and the grant transaction strips origin before storing; the
 * receiver rebuilds it from the sender's published kingdom
 * record. Flip to true ONLY in the same change that records the
 * publish in docs/audits/firestore-rules-release.json.
 */
export const VISA_ORIGIN_RULES_PUBLISHED = false;

/**
 * The snapshot shape actually stored in the visa document.
 * Origin rides only when the published rules accept it; while
 * they do not, it is stripped so the visa itself never breaks.
 * Pure and exported so the gate is regression-tested.
 */
export function visaSnapshotForStorage(
  snapshot: CitizenSnapshot,
  rulesPublished: boolean = VISA_ORIGIN_RULES_PUBLISHED
): CitizenSnapshot {
  const full = sanitizeCitizenSnapshot(snapshot);
  if (rulesPublished) return full;
  const { origin: _strippedOrigin, ...rest } = full;
  return rest;
}

export interface GrantVisaInput {
  fromUid: string;
  fromKingdomNameAr: string;
  toUid: string;
  snapshot: CitizenSnapshot;
  month: number;
  citizenId: number;
}

export interface GrantVisaResult {
  ok: boolean;
  visaId?: string;
  errorAr?: string;
}

export interface ReceivedVisaItem {
  visaId: string;
  fromUid: string;
  fromKingdomNameAr: string;
  month: number;
  snapshot: CitizenSnapshot;
}

/**
 * Element N3.3 — Grants one visa inside ONE Firestore transaction:
 *  - Pays the 20-gold fee into `worldPalace/current` in v2 silver
 *    shape, bound to this visa id (rules refuse a bare increment
 *    and refuse a visa whose fee did not land with it)
 *  - Writes `visaApplications/{visaId}` with status 'granted' and sanitized citizenSnapshot
 *  - AUD-14: carried wealth above the shared traveller cap is
 *    refused outright (the citizen stays home; local departure is
 *    only dispatched by the caller after a successful grant, so
 *    refusing here burns nothing)
 *  - Deterministic idempotency key `${fromUid}_${month}_${citizenId}` prevents double-charging or duplication.
 *
 * Local mode (`firebaseConfig = null`): returns `{ ok: false }` with zero network calls.
 */
export async function grantVisaTransaction(
  input: GrantVisaInput
): Promise<GrantVisaResult> {
  if (!isOnlineWorldEnabled()) {
    return { ok: false, errorAr: 'التأشيرات متاحة فقط في العالم المشترك' };
  }
  const services = await getFirebaseServices();
  if (!services) {
    return { ok: false, errorAr: 'خدمة العالم المشترك غير مهيأة' };
  }
  if (!input.fromUid || !input.toUid || input.fromUid === input.toUid) {
    return { ok: false, errorAr: 'وجهة السفر غير صالحة' };
  }

  // V3.351: origin is stored only once the candidate rules that
  // accept it are published (gate above); until then it is
  // stripped and the receiver rebuilds the documented origin
  // from the sender's published worldKingdoms record. Declared
  // limit until publish: a preserved earlier foreign origin
  // cannot cross the network, so the receiver records the
  // immediate sending kingdom.
  const sanitized = visaSnapshotForStorage(input.snapshot);
  if (!sharedVisaWealthAllowed(sanitized.wealth)) {
    return {
      ok: false,
      errorAr: `ثروة المسافر تتجاوز حد السفر المشترك (${MAX_SHARED_VISA_CARRIED_WEALTH}\nذهب) — لا يمكن إصدار التأشيرة`,
    };
  }
  const safeMonth = Math.max(0, Math.trunc(input.month));
  const visaId = `${input.fromUid}_${safeMonth}_${Math.trunc(input.citizenId)}`;
  const safeFromName = sanitizeDisplayText(
    input.fromKingdomNameAr,
    'مملكة مجاورة',
    MAX_KINGDOM_NAME_LENGTH
  );

  const { doc, runTransaction } = await import('firebase/firestore');
  const palaceRef = doc(services.db, 'worldPalace', 'current');
  const visaRef = doc(services.db, 'visaApplications', visaId);

  try {
    const granted = await runTransaction(services.db, async (tx) => {
      const existingVisa = await tx.get(visaRef);
      if (existingVisa.exists()) {
        return false;
      }

      const palaceSnap = await tx.get(palaceRef);
      const palaceData = palaceSnap.exists()
        ? (palaceSnap.data() as Record<string, unknown>)
        : null;
      const currentSilver = palaceData ? palaceSilver(palaceData) : 0;
      if (currentSilver === null) {
        // A corrupt palace balance is never guessed or clamped.
        throw new Error('CORRUPT_PALACE');
      }

      const docPayload: VisaApplication = {
        id: visaId,
        fromUid: input.fromUid,
        toUid: input.toUid,
        citizenSnapshot: sanitized,
        status: 'granted',
        month: safeMonth,
        fromKingdomNameAr: safeFromName,
        updatedAt: Date.now(),
      };

      tx.set(palaceRef, {
        ...encodePalaceMoney(currentSilver + VISA_FEE_GOLD * 100),
        ...(typeof palaceData?.lastReceiptId === 'string'
          ? { lastReceiptId: palaceData.lastReceiptId }
          : {}),
        lastVisaId: visaId,
      });
      tx.set(visaRef, docPayload);
      return true;
    });

    if (!granted) {
      return { ok: false, errorAr: 'تم إصدار هذه التأشيرة مسبقاً' };
    }
    return { ok: true, visaId };
  } catch {
    return { ok: false, errorAr: 'تعذر إتمام معاملة التأشيرة' };
  }
}

/**
 * Element N3.4 — Receives granted visas addressed to `myUid`.
 * Each visa is transitioned `'granted' -> 'received'` atomically inside its own
 * Firestore transaction so reloads NEVER duplicate an arriving citizen.
 *
 * Local mode (`firebaseConfig = null`): returns [] immediately with zero network calls.
 */
export async function receiveGrantedVisas(
  myUid: string
): Promise<ReceivedVisaItem[]> {
  if (!isOnlineWorldEnabled() || !myUid) return [];
  const services = await getFirebaseServices();
  if (!services) return [];

  const { collection, doc, getDoc, getDocs, limit, query, runTransaction, where } =
    await import('firebase/firestore');

  const q = query(
    collection(services.db, 'visaApplications'),
    where('toUid', '==', myUid),
    where('status', '==', 'granted'),
    limit(25)
  );
  const snap = await getDocs(q);
  if (snap.empty) return [];

  const received: ReceivedVisaItem[] = [];

  for (const docSnap of snap.docs) {
    const visaRef = doc(services.db, 'visaApplications', docSnap.id);
    try {
      const item = await runTransaction(services.db, async (tx) => {
        const fresh = await tx.get(visaRef);
        if (!fresh.exists()) return null;
        const data = fresh.data() as Partial<VisaApplication>;
        if (data.status !== 'granted' || data.toUid !== myUid) {
          return null;
        }
        if (!data.fromUid || data.fromUid === myUid) {
          return null;
        }

        const sanitized = sanitizeCitizenSnapshot(data.citizenSnapshot);
        // AUD-14: even a pre-cap visa document (wealth up to the old
        // 100,000 ceiling) arrives with at most the shared traveller
        // bound — the excess is refused, never credited.
        sanitized.wealth = clampSharedVisaWealth(sanitized.wealth);
        tx.update(visaRef, {
          status: 'received',
          updatedAt: Date.now(),
        });

        return {
          visaId: fresh.id,
          fromUid: data.fromUid,
          fromKingdomNameAr: sanitizeDisplayText(
            data.fromKingdomNameAr,
            'مملكة مجاورة',
            MAX_KINGDOM_NAME_LENGTH
          ),
          month:
            typeof data.month === 'number' && Number.isFinite(data.month)
              ? Math.max(0, Math.trunc(data.month))
              : 0,
          snapshot: sanitized,
        } satisfies ReceivedVisaItem;
      });
      if (item) {
        // V3.350: rebuild the documented mother-kingdom origin from
        // the sender's PUBLISHED kingdom record (name, king,
        // coordinates as published at receipt). A missing/invalid
        // record never blocks the arrival — the citizen lands with
        // empire origin instead of an invented country.
        if (item.snapshot.origin?.kind !== 'documented' && item.fromUid) {
          try {
            const kingdomSnap = await getDoc(
              doc(services.db, 'worldKingdoms', item.fromUid)
            );
            if (kingdomSnap.exists()) {
              const k = kingdomSnap.data() as Record<string, unknown>;
              const origin = sanitizeCitizenOrigin({
                kind: 'documented',
                countryNameAr: k.nameAr,
                kingNameAr: k.rulerName,
                wx: k.wx,
                wy: k.wy,
                kingdomUid: item.fromUid,
                enteredDay: null,
                entryMethod: 'visa',
              });
              if (origin.kind === 'documented') item.snapshot.origin = origin;
            }
          } catch {
            // Origin enrichment is best-effort; arrival proceeds.
          }
        }
        received.push(item);
      }
    } catch {
      // Skip contested/transient doc; next poll can retry safely
    }
  }

  return received;
}
