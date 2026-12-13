# Checkpoint V3.166 — 2026-12-13

Development only. Public remains V0.06; no public publish without احمد's explicit word.

## Shipped

Certificate speed, exact-preserving (`src/game/saveIntegrity.ts`): canonical save serialization appends fragments to one parts array and joins once instead of building a joined string at every nesting level. Output byte-identical (14/14 equivalence cases vs the pre-change implementation, including undefined/function dropping, non-finite numbers, Arabic strings, deep nesting).

## Measured (seed11, 12 months, no-tax + welfare)

- Fingerprints identical to V3.165: no-tax `02b1f867`, welfare `045fff31`.
- Wallet poverty 13.33% / 19.05%; employment 86.67% / 100%; arrears 0, silver conserved.
- Decision-private similarity **27.27% > 15% FAIL**; families path 77.48 / building 65.26 / job 48.72 / class 77.66 / outcome 78.50 / overlap 82.45 — all FAIL.
- Certificate 40/43; economy **not certified**. Welfare cell 86.8s vs 81.8s at V3.165 (machine contention; no speed closure claimed).

## Rejected by measurement (not shipped, files restored exactly)

1. Suppressing wheat foundation + unmet-food wheat signal in a trade/craft-dominant kingdom with a shop: fingerprint identical — the mill signal's bottleneck gate renamed it to wheat_farm (month 8 request), founding month 10. Suppressing only the named theme does not stop the chain.
2. Full wheat/mill/bakery suppression + plain bread surplus (wheat 14, bread 12/worker so the farming neighbor exports ready bread, imports 58–66 units/month from month 9): no-tax poor 2/15 -> 6/17 (35.29%), adults 15 -> 17, jobless 2 -> 4. The similarity gain is not earned while poverty pays for it; local wheat jobs were absorbing arrivals.
3. Hotel depth signal for the trade kingdom (3 seats): never founded — founder capital/grant slot consumed by cotton/weaver first. Trade-path seat creation needs survival economics/funding order, not a signal alone.

## Consultant inspection

- ChatGPT B4795–B4818 and Gemini T309–T311: only inspect notices reached this agent, not the content. Nothing inspected, run, linked or merged — parent needs to forward actual content.

## Tests

- `tests/v3166-cert-speed-test.ts` 14/14; `tests/v3165-food-surplus-test.ts` 9/9.
- TypeScript clean, build green, version gate V3.166.

## Next

Similarity: trade-path seats that actually found and survive (hotel/clothing_shop funding order) paired with the executable food alternative, so difference is earned without poverty paying. Owner liquidity months 10–12; certificate speed (chain tick dominant); specialist founding/survival across seeds; Firestore S17 staged unpublished; phone proof; Mohamed publishing entry; Qwen entry. Public V0.06.
