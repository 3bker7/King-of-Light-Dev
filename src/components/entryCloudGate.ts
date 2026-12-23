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

/** V3.2543: tutorial entry proof is uid-bound. The global
 *  `entered` flag let B's tutorial open while B's cloud
 *  check was still pending after A had entered. B opens
 *  only when B's own gate settled, B itself entered past
 *  the wait cap, or B's own wait cap elapsed. */
export function tutorialCloudGateReady(
  uid: string | null,
  gate: EntryCloudGate | null,
  enteredUid: string | null,
  timedOutUid: string | null,
): boolean {
  if (!uid) return true;
  if (enteredUid === uid || timedOutUid === uid) return true;
  return gate?.uid === uid && gate.status !== 'pending';
}

/** V3.2545: identity switch invalidates entry proof.
 *  V3.2543 bound proof to a uid but never cleared it:
 *  A entered, switched to B, then back to A while A's
 *  gate was pending again, and A's stale proof (or
 *  stale wait-cap timeout) reopened A's tutorial
 *  before A's save check settled. Only proof minted
 *  for the arriving uid survives a switch; a repeated
 *  callback for the same uid keeps its own proof. */
export function invalidateTutorialEntryProof(
  uid: string | null,
  enteredUid: string | null,
  timedOutUid: string | null,
): { enteredUid: string | null; timedOutUid: string | null } {
  return {
    enteredUid: uid !== null && enteredUid === uid
      ? enteredUid : null,
    timedOutUid: uid !== null && timedOutUid === uid
      ? timedOutUid : null,
  };
}

export function entryCloudGateNoteAr(state: EntryCloudGateState): string {
  switch (state) {
    case 'pending':
      return 'بنشوف حفظ حسابك قبل الدخول…';
    case 'failed':
      return 'ما قدرناش نشوف حفظ حسابك — ادخل بمملكتك على الجهاز.';
    case 'timed-out':
      return 'اتأخرت رؤية حفظ حسابك — ادخل بمملكتك على الجهاز.';
    default:
      return '';
  }
}

/**
 * V3.383: the 8s wait cap only opens the door — it does not cancel
 * the cloud read. If that read returns a newer save AFTER the
 * player entered and started playing the on-device kingdom,
 * applying it would wipe the progress just made, and uploading the
 * device kingdom would wipe the newer cloud copy instead. Neither
 * side may overwrite the other: defer, declare it, and let the
 * next entry (before play starts) apply the cloud save normally.
 */
export function lateCloudSaveDecision(entered: boolean): 'apply' | 'defer-declared' {
  return entered ? 'defer-declared' : 'apply';
}

export const LATE_CLOUD_SAVE_DEFERRED_AR =
  'حفظ أحدث في حسابك — لم نغيّر مملكتك. أعد الفتح لتطبيقه.';
