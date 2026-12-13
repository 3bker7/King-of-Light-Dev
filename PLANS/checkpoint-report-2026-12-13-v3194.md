# Checkpoint V3.194 — 2026-12-13

Development only. Public remains V0.07 (احمد published V3.193 as
V0.07, then said back to development); no new public publish
without احمد's explicit word. Accuracy first, then speed.

## احمد: exclamation mark → intended area + contextual choices
- Tapping the yellow "!" badge in the world flies the camera to
  that building and opens its card.
- Tapping "!" in the card opens four choice boxes whose routes
  depend on the case (احمد: flexible/smart — residents cannot be
  bought):
  - Shortage: go to the place / build the missing input's source /
    buy the missing quantity from the bourse / publish a buy
    request (market or alliance, real silver escrow, V3.193 route).
  - Unstaffed: go / build a house / open advisor / build a shop —
    never "buy residents".
  - Degraded upkeep: go / kingdom treasury / open bourse / advisor.
  - Land request: go / investment decision in advisor / build the
    project yourself / alliance & embassies.
  - Project waiting: go / advisor / bourse / alliance & embassies.
- Routes derive from the same live alert derivation
  (`alertRoutes` in buildingAlerts.ts); shortage alerts now carry
  the real missing resource + quantity.

## احمد: goals UI/UX — daily / weekly / monthly / challenge
Objectives panel now has four phone tabs (44px targets):
يومية (20 open goals) / أسبوعية / شهرية / تحدي (challenge
missions: 50k month, 250-player trade, 2000 invest, alliance,
endless invite-friend) with level objectives + personal goal +
chronicle under challenge. Cards read real recorded progress and
real claims only (`openGoalCards`); play-time goals show no
invented minutes and stay optional; no new rewards or state.

## احمد: citizen name audit
«البزاز» (historic cloth merchant, reads obscene in modern slang)
removed from family names, replaced by «الحريري» in the same slot.
All given/family pools reviewed for meaning/slang misreading;
`BLOCKED_NAME_TOKENS` + `cleanCitizenName` cleans old saves on
hydrate (هند البزاز → هند الحريري), preventive test pins pools.

## Tests
`v3194-alert-routes-goals-ui` 25/25, TypeScript clean, build
green, version gate V3.194. Phone proof owed by احمد's device.
