# V3.140 checkpoint — solvent-owner broker-gate exemption (2026-12-13)

Development only. Public stays V0.06. Similarity below 15% NOT
proven; economy NOT certified.

## Root (measured seed11, 12 months, no-tax vs welfare)
- V3.139 baseline reproduced exactly: certificate 40/43,
  decision-private similarity 26.67%, no-tax wallet poverty
  5/17 = 29.41%, welfare 2/15 = 13.33%, employment
  82.35% / 86.67%, silver conserved, arrears 0, rerun/resume
  identical (no-tax fingerprint 09ff982c).
- V3.139's broker buy gate restored no-tax poverty but cut
  welfare employment 100 -> 86.67% (productive seats 15 -> 13):
  solvent welfare owners were blocked from cycles their purse
  could carry beyond the protected wage float.

## Experiments measured and rejected
- Actual-stock broker quote for the whole gate (bid+ask):
  welfare employment 93.33% but welfare wallet poverty
  13.33 -> 26.67%, no-tax poverty back to 35.29%, decision
  similarity 27.78%. Rejected.
- Actual ask only, neutral bid: welfare employment 100%,
  income poverty 0%, but no-tax poverty 35.29% and decision
  similarity 27.78%. Rejected.
- Same-owner internal-leg exemption alone: seed11 identical
  to V3.139 in both cells. Kept as principled (no spread is
  paid on an internal move), no improvement claimed.
- Solvent exemption only when input store below one cycle:
  seed11 identical to V3.139. Rejected.

## Fix
- `brokerBuyGateExempt(sameOwner, purseSilver, wageFloatGold)`:
  exempt when same owner, or owner purse >= two months of his
  filled crew's real wage bill. Settlement still spends only
  above the one-month float (V3.112), so no wage money is
  risked; exempt owners still obey the live-mid margin law.
- Exemption lookup runs only for cycles the broker basis would
  block (hot-path guard). Order pricing extracted to one
  actual-quote helper with tick-cached competitor counts;
  stock/cash stay live. No price change, subsidy, credit, or
  minted money/goods.

## Measured after (seed11, 12 months)
- Certificate 40/43 (unchanged; 3 similarity gates fail).
- No-tax identical to V3.139: fingerprint 09ff982c, wallet
  poverty 29.41%, employment 82.35%, private
  mill+flax2+weaver+shop2, owners 6.
- Welfare employment 86.67 -> 100% (seats 13 -> 15), wallet
  poverty 13.33 -> 6.67% (1/15), income poverty
  13.33 -> 0%, private wheat4+mill2+bakery2+shop, owners 9,
  fingerprint 8ba67759.
- Decision-private similarity 26.67 -> 27.78% declared worse
  (still >15% FAIL). Families: path 77, building 70.22,
  job 27.14, class 71.17, outcome 82.6, overlap 79.87
  (overlap improved from 88.6; job family back above 15).
- Silver conserved exactly both cells, arrears 0,
  rerun/resume identical.

## Tests
- v3140 8/8, v3139 9/9, v3138 7/7, v3115 19/19,
  TypeScript clean, build green, version gate V3.140.

## Open
- Similarity 27.78% decision-private vs below-15% rule;
  every family above 15% in this cell.
- Founder capital binding no-tax months 11-12.
- Consultant content (Gemini/ChatGPT latest) did not reach
  core agent; not inspected/linked, not claimed.
- Qwen entry, Mohamed clothing publish, phone proof, S17.
