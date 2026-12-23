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
  /** V3.2548: identity epoch that minted this gate. A
   *  stale bootstrap callback from before an identity
   *  switch (A->B->A) must not settle A's new gate. */
  epoch: number;
}
/** V3.2548: tutorial entry proof, bound to uid AND the
 *  identity epoch that minted it. */
export interface TutorialEntryProof {
  uid: string;
  epoch: number;
}
/** Only a callback from the CURRENT identity epoch may
 *  mint proof; a stale entry/timeout callback from
 *  before a switch mints nothing. */
export function mintTutorialEntryProof(
  uid: string | null,
  epoch: number,
  currentEpoch: number,
): TutorialEntryProof | null {
  if (!uid || epoch !== currentEpoch) return null;
  return { uid, epoch };
}
/** V3.2552: a stale timeout callback is a complete
 *  no-op — it returns prev untouched, so it can neither
 *  erase a newer proof nor mint its own. A current
 *  timeout replaces any old-epoch prev. */
export function applyEntryTimeoutProof(
  prev: TutorialEntryProof | null,
  uid: string | null,
  epoch: number,
  currentEpoch: number,
): TutorialEntryProof | null {
  const proof = mintTutorialEntryProof(uid, epoch, currentEpoch);
  return proof ?? prev;
}

/** V3.2552: a stale bootstrap gate write is a complete
 *  no-op — it must not overwrite the current arrival's
 *  gate and re-block (or settle) the door. */
export function applyEntryCloudGate(
  prev: EntryCloudGate | null,
  next: EntryCloudGate,
  currentEpoch: number,
): EntryCloudGate | null {
  return next.epoch === currentEpoch ? next : prev;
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
  epoch?: number,
): Exclude<EntryCloudGateState, 'timed-out'> {
  if (!uid) return 'not-required';
  // No settled check for this exact user yet (including the frame
  // before bootstrap marks pending) — wait, never guess ready.
  // V3.2548: a gate minted in an older identity epoch is
  // not this arrival's check either.
  if (!gate || gate.uid !== uid ||
      (epoch !== undefined && gate.epoch !== epoch))
    return 'pending';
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
  enteredProof: TutorialEntryProof | null,
  timedOutProof: TutorialEntryProof | null,
  epoch: number,
): boolean {
  if (!uid) return true;
  const proofOk = (proof: TutorialEntryProof | null) =>
    proof?.uid === uid && proof.epoch === epoch;
  if (proofOk(enteredProof) || proofOk(timedOutProof))
    return true;
  return gate?.uid === uid && gate.epoch === epoch &&
    gate.status !== 'pending';
}

/** V3.2553: wait-cap timer identity is uid+epoch+gate
 *  only. Both auth legs build a fresh user object for
 *  the same uid; depending on the object rearmed the
 *  8s cap (~16s wait). Same identity, same key. */
export function entryCloudWaitTimerKey(
  uid: string | null,
  epoch: number,
  rawGate: Exclude<EntryCloudGateState, 'timed-out'>,
): string | null {
  if (!uid || rawGate !== 'pending') return null;
  return `${uid}:${epoch}:${rawGate}`;
}

/** V3.2555: tutorial gate cap timer identity is
 *  uid+epoch+entered+ready only. A same-uid auth
 *  callback builds a fresh user object; depending on
 *  it rearmed the 8s cap. Same identity, same key. */
export function tutorialGateTimerKey(
  uid: string | null,
  epoch: number,
  entered: boolean,
  ready: boolean,
): string | null {
  if (!uid || !entered || ready) return null;
  return `${uid}:${epoch}`;
}

/** V3.2558: classify-stuck timer identity is
 *  uid+unknown-kind only. A same-uid auth callback
 *  builds a fresh user object; depending on it
 *  restarted the escape cap. Same identity, same key. */
export function classifyTimerKey(
  uid: string | null,
  accountKind: string,
): string | null {
  if (!uid || accountKind !== 'unknown') return null;
  return uid;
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

/** V3.2564: explicit-login story permit belongs to the
 *  identity arrival that earned it. Any later auth
 *  identity switch (A->B, B->A return, sign-out, external
 *  sign-in) clears it; only an explicit popup still in
 *  flight ('pending') survives its own arrival switch.
 *  First callback (undefined prev) and same-uid fresh
 *  objects never clear. */
export function authSwitchClearsStoryPermit(
  prevUid: string | null | undefined,
  nextUid: string | null,
  justSignedIn: string | null,
): boolean {
  if (prevUid === undefined || prevUid === nextUid)
    return false;
  return justSignedIn !== 'pending';
}
