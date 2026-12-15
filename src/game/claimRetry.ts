// V3.317 (ChatGPT review on V3.315): claim-button retry honesty.
//
// Pressing «استلم الجائزة» disables the button at once so one press
// can never dispatch twice. But when the treasury cannot cover the
// reward the engine deliberately keeps the goal in `ready` and shows
// «اضغط تاني لما الخزينة تكفي» — the button must become pressable
// again after that message, not stay disabled until the panel is
// remounted. The old release depended solely on the openGoals object
// changing identity; if a press produced no state change at all
// (no handler, no-op dispatch) the pressed mark stuck forever.
//
// Rules, pure and testable:
// - press: first press accepted, repeats while pressed rejected.
// - outcome known (goals/toasts changed): a pressed id still in
//   `ready` was rejected (uncovered treasury) -> release it; an id
//   no longer ready was paid/expired -> keep the mark, its card no
//   longer offers a button and the engine refuses a second pay.
// - stale fallback (timer): release only if still ready, so a paid
//   claim is never re-armed by the timer.

export function pressClaimId(
  pressed: readonly string[], claimId: string,
): { pressed: string[]; accepted: boolean } {
  if (pressed.includes(claimId)) return { pressed: [...pressed], accepted: false };
  return { pressed: [...pressed, claimId], accepted: true };
}

export function releaseRejectedClaims(
  pressed: readonly string[], ready: readonly string[],
): string[] {
  return pressed.filter((id) => !ready.includes(id));
}

export function releaseStaleClaim(
  pressed: readonly string[], ready: readonly string[], claimId: string,
): string[] {
  return ready.includes(claimId)
    ? pressed.filter((id) => id !== claimId)
    : [...pressed];
}
