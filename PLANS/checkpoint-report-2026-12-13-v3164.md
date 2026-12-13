# Checkpoint V3.164 — 2026-12-13

Development only. Public remains V0.06; no public publish without احمد's explicit word.

## Shipped

1. **Reciprocal wholesale imports** (`src/game/worldDemand.ts`): a neighboring kingdom selling genuine surplus now receives the same sell-side price (`getSellPrice`, ~0.7× live) this kingdom receives when exporting surplus, instead of full retail. Paying retail made every imported unit lose money before the local broker shop's wholesale (0.8×) / retail margin could stay in the kingdom. The live-price guard (refuse imports above 1.5× anchor) is unchanged and reads the live price. Finite neighbor stock/purse, reserve caps and silver conservation unchanged; no money or material created.
2. **Certificate speed, exact-preserving** (`src/game/production.ts`, `src/game/saveIntegrity.ts`): dense cube ids reuse immutable slot-key strings; byte→hex uses a precomputed table. Forged/out-of-range ids keep template semantics; SHA-256 output byte-identical (known vector in test).

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.163: no-tax `0d153dbf`, welfare `59d5310e` (world imports were 0 units in these cells, so the price law is proven by unit test, not by this cell).
- Wallet poverty 13.33% / 33.33%; employment 86.67% / 85.71%.
- Decision-private similarity **27.27% > 15% FAIL**; families path 77.48 / building 65.26 / job 32.05 / class 77.66 / outcome 80.19 / overlap 89.26 — all FAIL.
- Certificate 40/43; economy **not certified**. Welfare cell 76.4s vs 89.6–94.0s in the two preceding runs this cycle; machine contention possible, no speed closure claimed.

## Rejected experiment (reverted, recorded in test header)

Suppressing wheat foundation + unmet-food signals in a trade-dominant kingdom with a shop: decision-private similarity 27.27% → **9.09%**, but no-tax wallet poverty 13.33% → **35.29% (6/17)**, jobless 2 → 4, certificate 40/43 → 39/43. Diagnosis: world imports were **0 units every month** (warehouse crops above reserve; neighbor bread/wheat surplus zero under target-stock law), unmet food unchanged — the external alternative was not executable in the need period, so the difference was forced, not earned. Similarity never ships over poverty/employment harm. Next similarity step must first make the alternative real (executable supply in period) or deepen dominant-path jobs that absorb arrivals.

## Consultant inspection

- ChatGPT B4735–B4746, B4747–B4758, B4759–B4770, B4771–B4782 and Gemini T303–T305, T306–T308: only browser-task summaries reached this agent, not the actual TypeScript. Nothing compiled, run, uploaded or linked as-is. Principles adopted after inspection: alternative must be executable in the need period with quantity/transport/labor/cost evidence; demand identity must not duplicate across revisions; final consumption ≠ production/sale/delivery; resource distance is difference, not similarity; dependency direction consumer→supplier. Rejected as not canon: dates/honey `external_only` and wheat reserve/quarantine classifications (conflict with implemented local chains and احمد's direction); Gemini example percentages (80% guarantee, similarity examples) are not proof of live compliance. Gemini T303–T308 topics (wind/mills, astronomy/calendar, dyes, libraries) are new-system proposals outside the current priority (links/economy/similarity/private projects) — not linked.

## Tests

- `tests/v3164-reciprocal-wholesale-test.ts` 7/7 (import quantity, sell-side price, silver conservation, dear-import guard, slot keys, SHA vector).
- `tests/world-demand-wage-test.ts` 17/17; `tests/v3163-cert-speed-test.ts` 5/5.
- TypeScript clean, build green, version gate V3.164.

## Open

Similarity <15% (all families), welfare wallet poverty 33.33%, owner liquidity months 10–12, full certificate completion, specialist founding/survival across seeds, Firestore S17 staged unpublished, phone proof on احمد's device, Mohamed publishing entry, Qwen entry. Public V0.06.
