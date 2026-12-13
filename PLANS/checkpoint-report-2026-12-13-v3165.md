# Checkpoint V3.165 — 2026-12-13

Development only. Public remains V0.06; no public publish without احمد's explicit word.

## Shipped

1. **Executable reciprocal food alternative** (`src/game/worldDemand.ts`): plain (farming specialty) wheat yield 13 -> 16/worker, and neighbor food surplus is stock above ONE month of its own need instead of above its 2.5-month buying target. Root measured V3.164: at 13/worker plain produced less wheat than its own people ate (1391 vs need 1530) and the buying-target selling floor meant no neighbor ever held exportable food — imports were 0 units every month, so the trade kingdom's external food alternative was not executable in the need period. The neighbor always retains a full month of food cover; stock and silver move together at the V3.164 sell-side wholesale price; dear-import guard, finite purses/stock and silver conservation unchanged; nothing created.
2. **Certificate speed, exact-preserving** (`src/game/needs.ts`): `livingFactorForWorkers` computed each worker's mean food history twice per tick (existence check + factor); now once, same arithmetic.

## Measured (seed11, 12 months, no-tax + welfare)

- Wallet poverty 13.33% / **33.33% -> 19.05%**; employment 86.67% / **85.71% -> 100%**; welfare income poverty 9.52% -> 0%, welfare seats filled 18 -> 21, arrears 0, silver conserved.
- Decision-private similarity **27.27% > 15% FAIL** (unchanged); families path 77.48 / building 65.26 / job 48.72 (worse than 32.05, declared) / class 77.66 / outcome 78.50 / overlap 82.45 — all FAIL.
- Certificate 40/43; economy **not certified**. Welfare cell 81.8s (machine contention possible; no speed closure claimed).
- Fingerprints: no-tax `02b1f867`, welfare `045fff31`.

## Consultant inspection

- Gemini T309–T311: only an inspect notice reached this agent, not the content. Nothing from it was inspected, run, linked or merged — parent needs to forward actual content for inspection.

## Tests

- `tests/v3165-food-surplus-test.ts` 9/9 (surplus above cover imports, wholesale price, cover retained, silver conserved, at-cover sells nothing, living-factor exactness).
- `tests/v3164-reciprocal-wholesale-test.ts` 7/7; `tests/world-demand-wage-test.ts` 17/17.
- TypeScript clean, build green, version gate V3.165.

## Next

Similarity: now that the food alternative is executable, re-measure trade-kingdom wheat suppression paired with real imports (V3.164 rejection was imports=0; that root is fixed). Owner liquidity months 10–12; certificate speed (chain tick dominant); specialist founding/survival across seeds; Firestore S17 staged unpublished; phone proof; Mohamed publishing entry; Qwen entry. Public V0.06.
