# Checkpoint V3.193 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word. Accuracy first, then speed.

## احمد UI request (screenshot, build menu)
Tapping a material chip (glass/brick/wood/…) now opens four real
choices in a 2x2 phone grid (44px targets):
1. **بناء** — build the material's producer (existing real route).
2. **شراء من البورصة** — buy the missing quantity at the live
   bourse price (existing real route).
3. **نشر طلب شراء في السوق** — publish a buy request: real
   treasury silver escrowed at the bourse price, fulfilled at once
   only from a real private store's stock (goods -> warehouse,
   escrow -> owner, store decremented); otherwise stays open and
   cancellable with whole refund. Never fulfilled from thin air.
4. **طلب من التحالف (الأصدقاء - التحالف - السفارات)** — recorded
   with the same escrow only when a live ally/embassy exists;
   with zero allies the choice opens the embassies panel instead
   of recording a request to nobody.

Open requests show under the choices with cancel/refund. Requests
persist in save (sanitized on hydrate); open escrow counts in the
silver conservation ledger. Duplicate open request per
channel+resource refused; insufficient treasury refused.

## Note
V3.192 already fixed fake satisfaction (genesis 85 -> 1, basics
complement, can fall to 1) and the black kingdom/world seconds at
start — both pending احمد phone proof, not owner-closed.

## Tests
`v3193-material-four-routes` 18/18, TypeScript clean, build green,
version gate V3.193.

## Next
احمد phone proof (four choices + V3.192 fixes); seed42 poverty;
family similarity; similarity metric decision (احمد); Instinct
never idle, accuracy then speed.
