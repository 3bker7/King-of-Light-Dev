# Checkpoint V3.189 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Rejected by measurement — arrival-queue growth valve
Seed42 welfare wallet poverty 45.83% (11/24, income poverty
4.17%, employment 95.83%) was diagnosed as arrival-wave purse
dilution. Two growth-valve variants were measured (12 months,
welfare/no-tax) and both rejected:

- Vacant seats must exceed ALL jobless adults: seed42 welfare
  employment 95.83% -> 46.67%, income poverty 4.17% -> 53.33%.
- Vacant seats must exceed RECENT arrivals only (CV filed this or
  last month): seed42 welfare wallet poverty 45.83% -> 35.29%,
  but employment 95.83% -> 88.24% and income poverty 4.17% ->
  11.76%; seed11 wallet poverty 13.33%/19.05% -> 41.67%/40.00%,
  certificate 40/43 -> 38/43.

Slower growth starves private founding; arrival purse dilution is
the price of the founder/worker inflow that later pays wages.
Reverted in full; preventive test
`tests/v3189-growth-valve-test.ts` pins the shipped valve
(satisfaction + housing capacity + one real vacant seat) and the
rejection evidence. No game logic changed in this slice
(test + checkpoint + version only), so V3.188 measurements stand:
decision-private similarity 9.09% < 15% PASS, old families FAIL,
seed11 poverty 13.33%/19.05%, certificate 40/43, economy not
certified, official similarity metric still احمد's decision
(`PLANS/similarity-metric-decision-2026-12-13.md`).

Also verified: cell order does not change results (seed11 both
pattern orders identical) — no cross-cell state leak in harness.

## Next (not growth throttling)
Seed42 arrival-purse root via owner liquidity months 10-12 /
living-allowance cap diagnosis; craft-cell founding measurement;
full 6x4x36 gate run; احمد phone proof. Instinct/DeepSeek/
ChatGPT/Gemini tasking is parent/browser work.
