/**
 * Entry cloud gate (V3.254): a signed-in player must not enter before
 * App's cloud-save check/download for THIS user has settled — otherwise
 * the kingdom (and level) can change underneath them after entry.
 * A visible failure, or the wait cap, lets them continue with the
 * on-device kingdom: the door never traps the player forever.
 */
export type EntryCloudGateStatus = 'pending' | 'ready' | 'failed';
export interface EntryCloudGate {
  uid: string;
  status: EntryCloudGateStatus;
}
export type EntryCloudGateState =
  | 'not-required'
  | 'pending'
  | 'ready'
  | 'failed'
  | 'timed-out';

/** Long enough for a slow phone/network, short enough to never trap. */
export const ENTRY_CLOUD_WAIT_CAP_MS = 8000;

export function entryCloudGateFor(
  uid: string | null,
  gate: EntryCloudGate | null,
): Exclude<EntryCloudGateState, 'timed-out'> {
  if (!uid) return 'not-required';
  // No settled check for this exact user yet (including the frame
  // before bootstrap marks pending) — wait, never guess ready.
  if (!gate || gate.uid !== uid) return 'pending';
  return gate.status;
}

export function entryCloudGateNoteAr(state: EntryCloudGateState): string {
  switch (state) {
    case 'pending':
      return 'بنفحص حفظك السحابي قبل الدخول…';
    case 'failed':
      return 'تعذر فحص حفظك السحابي — تقدر تدخل بمملكتك على الجهاز.';
    case 'timed-out':
      return 'تأخر فحص حفظك السحابي — تقدر تدخل بمملكتك على الجهاز.';
    default:
      return '';
  }
}
