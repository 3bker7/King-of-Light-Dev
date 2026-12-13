# V3.138 checkpoint — first-cycle input allowance (2026-12-13)

Development only. Public stays V0.06. Similarity below 15% NOT
proven; economy NOT certified.

## Root (measured seed11 no-tax, 12 months)
- Wheat founded month10, owner purse 3.12 gold, filled-crew wage
  float 28 gold. V3.112 wage protection blocked every seed
  purchase (spendable above float = 0): no sowing, no sales,
  wage arrears, liquidation month11.
- Structural deadlock: founder reserve >= 1 month crew wages
  (احمد half-to-one plot rule) + inputs only from purse above
  the wage float = input-fed producers cannot make first sales
  without first input they cannot buy. No-input producers
  (flax/cotton) escape; wheat/mill/bakery/weaver can deadlock.

## Fix
- `firstCycleInputAllowance` in chains.ts: a private producer
  with no sales last month may settle input units missing for
  ONE recipe cycle, bounded by its real purse at the frozen
  order price. Bulk beyond one cycle and established sellers
  keep full V3.112 protection. No credit, no minted money,
  no free goods; remainder returns to seller as before.

## Measured (seed11, 12 months, no-tax vs welfare)
- Wheat month11 sales 0 -> 42.165 gold; warehouse wheat 0 -> 99.
- Mill owner purse month12 0.48 -> 10.84 gold.
- Wheat still liquidates month11/12: seed purchases 43.285 >
  sales 42.165, wage arrears 28. Next root: broker bid/ask
  margin vs live-price margin law (chainCycleLossMaking reads
  live prices, not actual broker bid received / ask paid).
- Certificate 39/43 (unchanged). Decision-private similarity
  27.78% (unchanged, >15% FAIL). Families path 77, building
  70.22, job 27.14, class 71.17, outcome 83.42, overlap 81.08.
- No-tax private mill+flax2+weaver+shop2, wallet poverty 6/17
  = 35.29% (unchanged, over 35% gate), employment 82.35%.
- Welfare private wheat4+mill2+bakery2+shop, wallet poverty
  1/15 -> 2/15 = 13.33% declared worse, employment 100%.
- Silver conserved exactly both cells, arrears 0 at final
  measurement, rerun/resume identical.

## Tests
- v3138 7/7, v3137 5/5, TypeScript clean, build green,
  version gate ok V3.138.

## Open
- Similarity 27.78% vs below-15% rule; shared chain core.
- Broker margin law vs actual quotes; wheat survival.
- Founder capital binding months 11-12 no-tax.
- Welfare wallet poverty worsened 1/15 -> 2/15.
- Consultant content (Gemini/ChatGPT latest) did not reach
  core agent; not inspected/linked, not claimed.
- Qwen entry, Mohamed clothing publish, phone proof, S17.
