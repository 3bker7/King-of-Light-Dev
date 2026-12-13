# V3.139 checkpoint — broker-basis input-buy gate (2026-12-13)

Development only. Public stays V0.06. Similarity below 15% NOT
proven; economy NOT certified.

## Root (measured seed11, 12 months, no-tax vs welfare)
- V3.138 baseline reproduced exactly: certificate 39/43,
  decision-private similarity 27.78%, no-tax wallet poverty
  6/17 = 35.29% (over the 35% gate), welfare 2/15 = 13.33%,
  employment 82.35% / 100%, silver conserved, arrears 0.
- A private producer sells output to the broker shop at its BID
  and buys input at its ASK, but the V3.115 margin law valued
  both at the live mid price. Measured V3.138 wheat: seed
  purchases 43.285 gold > sales 42.165 gold while the mid law
  read the cycle profitable — the owner kept buying seeds into
  liquidation.

## Experiments measured
- Broker basis on the PRODUCTION pause: worse — welfare
  employment 100 -> 86.67%, decision similarity 27.78 ->
  29.17%, certificate still 39/43. A paused crew still draws
  wages; the owner liquidates idle. Rejected for production.
- Broker basis only on NEW input purchases from a broker shop
  (dispatch buy gate); production with stocked sunk input and
  crown wholesale pull keep the live-mid basis they price at.
  Shipped.

## Fix
- `brokerSidePrice` in chains.ts: neutral broker quote
  (half-full shelf, one competitor, reputation 50 as dispatch
  hardcodes); unpriced goods stay 0, no invented price.
- `chainCycleLossMaking(theme, prices, basis)`: 'broker'
  values output at bid, input at ask; default 'mid' unchanged
  for production pause and crown pull.
- Dispatch: private consumer buying recipe input FROM a
  shop/grand_market is gated on the broker basis. No price
  change, no subsidy, no minted money or goods.

## Measured after (seed11, 12 months)
- Certificate 39/43 -> 40/43. No-tax wallet poverty
  35.29% -> 29.41% (5/17, back under the 35% gate);
  employment 82.35% unchanged; private mill+flax2+weaver+shop2,
  owners 6.
- Decision-private similarity 27.78% -> 26.67% (still >15%
  FAIL). Families: path 77, building 67.5, job 14.84 (first
  family under 15), class 68.31, outcome 85.4, overlap 88.6 —
  all other families FAIL.
- Welfare: private wheat3+mill3+bakery3+shop, owners 9 -> 10,
  wallet poverty 13.33% unchanged, employment 100 -> 86.67%
  declared worse.
- Silver conserved exactly both cells, arrears 0, rerun/resume
  identical (fingerprint 09ff982c no-tax).

## Tests
- v3139 9/9, v3138 7/7, v3115 19/19, TypeScript clean,
  build green, version gate V3.139.

## Open
- Similarity 26.67% decision-private vs below-15% rule;
  path/building/class/outcome/overlap families far above.
- Welfare employment fell 100 -> 86.67% under the buy gate.
- Founder capital binding no-tax months 11-12.
- Consultant content (Gemini T145-T153 / ChatGPT latest) did
  not reach core agent; not inspected/linked, not claimed.
- Qwen entry, Mohamed clothing publish, phone proof, S17.
