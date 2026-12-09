# Close-workers — Gemini ideas audit (2026-12-09)

Sandbox: `king-of-light-sandbox-close-workers` (copy of
`king-of-light-sandbox-close-market`, no node_modules/dist in the
delivered tree). No push, no PRO change, no live deploy.

## Verdict per idea

Already holding — NOT rebuilt:
- Workers/queues: labor matching (competence + waiting queue,
  spread-first seating, crewSize cap, displacement without
  oscillation), housing queue, arrival-camp sync from that queue.
- Clear separation: 3-cube vision steering, personal-space radius,
  dwell-slot fan-out at shared doorsteps (close-visual hardened).
- Advisor sync: stale-line filter against live cubes/staffing,
  daily secretary snapshot, actionable notifications with exact
  target surfaces.
- Market pricing: single price law (`pricing.ts`), silver market
  currency v2 (close-market), open bourse with anti-forgery bands.
- Shared memory: Blackboard shared facts with age/knownness,
  episodic memory with witness/hearsay shares.
- Rejected as unproven/risky here: Web Workers / SharedArrayBuffer,
  a new queue engine, a new pricing model, an advisor rewrite.
  No measurement in this tree justifies them; smallest safe change
  only.

Proven gaps — merged (test was 3/13 on the parent tree, 13/13 here):
1. Workers: crew extraction and payroll distribution accepted every
   claimant seated on a slot — over crewSize, theme-mismatched, and
   duplicated records were counted and PAID. One shared
   `seatedCrewBySlot` (cap + theme match + one job per citizen +
   id order) now feeds both, so counted workers == paid workers.
2. Advisor alerts: duplicated synced records (same fax / same
   embassy proposal delivered twice) raised duplicate notifications
   and inflated the badge. Dedupe by stable id, first wins.
3. Market pricing: a corrupt shared price (NaN / negative /
   Infinity / 0) fell to a FLOOR price (clothes 1, wholesale 0.5)
   instead of the anchor the module law promises. `liveOrAnchor`
   now guards clothing/shoes/wholesale/repair/material index;
   honest live prices still move prices.
4. Shared memory state: a stale out-of-order Blackboard post
   overwrote a newer shared fact, and a non-finite month was
   accepted. Stale posts are refused; same-month refresh still lands.

## Verification
- `bun tests/close-workers-test.ts` — 13/13 (3/13 on parent code).
- Neighbours: gemini-priorities 14/14, noor-brain 128/0,
  market-silver-migration ALL PASS; advisor 34/0,
  action-notifications 30/0, payroll-crew 20/0, payroll-v1 36/0
  (these four import `../repo/...`, run via a temporary `repo -> .`
  symlink, removed after). pricing-test 54 passed / 7 failed —
  IDENTICAL on parent pricing.ts (stale pre-silver anchors in the
  test), not a regression from this change.
- `npm run lint` (tsc) clean. `npm run build` succeeds
  (pre-existing chunk-size warning only).
- NO-REPEAT entry added to `docs/NO-REPEAT-PREVENTION.md`.
- Desktop/headless only — no phone proof claimed.
