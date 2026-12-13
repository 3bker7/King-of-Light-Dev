# Checkpoint V3.137 — 2026-12-13

Development only. Public stays V0.06 (no publish without احمد's explicit word).

## Root measured (seed11, 12 months, no-tax vs welfare, V3.136 baseline reproduced)
- Decision-private similarity 31.11% (above احمد's <15% — FAIL declared).
  Families: path 77, building 70.48, job 35.38, class 68.31, outcome
  80.74, overlap 81.95 — all FAIL. Certificate 40/43.
- No-tax: flax+weaver+shop x2+wheat (5, owners 5, wallet poverty
  4/17=23.53%, income poverty 23.53%, employment 13/17=76.47%, waiting
  4). Welfare: wheat x4+mill x2+bakery x2+shop (9, owners 9, wallet
  poverty 1/15=6.67%, income poverty 0%, employment 15/15, warehouse
  wheat 240 cap m6-m12, bread 86). Silver delta 0, arrears 0.
- Founder capital is the binding constraint in no-tax at month 11-12,
  not signals/land cap/plots: signals named mill (unmet, duplicate
  redirect), flax (depth), hotel, shop; partner surplus above reserve
  + wage protection totalled only ~17-24 gold vs asks 32-129. A stale
  pending second-wheat request (month8, ask48, founder citizen 1)
  still occupied the grant slot/founder at month 12 after the first
  wheat founded month10 with no mill standing.

## Experiments measured and rejected (same cell unless stated)
- Wage-bill protection 2mo->1mo: identical. Rejected (no weakening
  V3.111 without evidence).
- Partner reserve crown/2->land/2: no-tax private 7, poverty 5/15,
  similarity 61.90%. Rejected (food convergence + flooding).
- Partner reserve crown/2->crown/3: no-tax private 8, poverty 1/19,
  employment 17/19, but similarity 48.61% and wheat warehouse 240.
  Rejected (convergence; weakens احمد's half-to-one-plot reserve).
- Dominant-depth-only lower partner reserve: private 4, poverty 5/14,
  similarity 36.11%. Rejected.
- Margin redirect must skip oversupplied upstream: welfare wheat
  4->3 but bakery 2->3, bread 240, employment 15/15->14/15,
  similarity unchanged 31.11%. Rejected as shipped change.
- Partner-financed request not consuming treasury grant slot:
  seed11 identical; shipped as principled no-repeat (treasury pays
  zero, rhythm governs king's money only).
- 18-month baseline probe was interrupted by a runtime restart with
  empty output files; no result claimed from it.

## Shipped V3.137
1. `duplicateIntermediateWithoutDownstream` (businessSignals, derived
   from CHAIN_RECIPES): pending duplicate intermediate request is
   pruned when its first producer already stands and no downstream
   consumer stands — the missing consumer is the named need.
   First-of-theme and final goods never touched.
2. Partner-financed requests no longer consume the treasury grant
   rhythm when the slot/cap actually blocks them (privateLand).
3. Measured seed11 m12: decision-private similarity 31.11%->27.78%
   (still >15% FAIL; families path 77, building 70.22, job 27.14,
   class 68.31, outcome 83.94, overlap 81.92 — all FAIL). No-tax
   private 5->6 (mill+flax x2+weaver+shop x2, owners 6), employment
   13/17->14/17=82.35%, income poverty 23.53%->17.65%, waiting 4->3;
   wallet poverty 4/17->6/17=35.29% DECLARED WORSE (just over the
   35% gate; wheat farm closed month12, founder/partner drain).
   Welfare unchanged. Silver delta 0, arrears 0, rerun/resume
   identical (fingerprint 1ca8599c no-tax, 8cdb79a4 welfare).
   Certificate 39/43 (poverty gate + 3 similarity gates fail).
4. Seed42 12mo probe: identical with/without the stale-duplicate
   guard (no-tax flax+shop x2, poverty 4/13; welfare mill x2+wheat
   x2+bakery+shop, poverty 5/15, wheat 240; decision similarity
   16.67% — still >15%).

## Tests
v3137 5/5, v3136 4/4, v3135 4/4, v3134 3/3, v3133 4/4, v3132 7/7,
v3128 4/4, v3120 6/6, v3119 7/7, v3118 13/13, tsc clean, build
green, version-gate V3.137.

## Consultants
Gemini T112-T135 and ChatGPT latest TS: only readiness notifications
reached this agent, actual content did not — not inspected, not
linked, no blind integration. Qwen still blocked (age/account,
احمد when free). Firestore S17 staged unpublished. Phone proof
outstanding.

## Next
Founder capital without weakening احمد's reserve or food convergence;
no-tax wallet poverty recovery / wheat-owner liquidity; wheat flood
longer horizon + mill-store distribution; similarity <15% every
family; economy certification. Public V0.06.
