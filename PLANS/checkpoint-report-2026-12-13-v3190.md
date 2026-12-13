# Checkpoint V3.190 — 2026-12-13

Development only. Public remains V0.06; no public publish without
احمد's explicit word.

## Shipped — partial wage-debt settlement (owner liquidity)
Recorded overdue private wages no longer wait for the owner to
cover debt + current wage in full (all-or-nothing, V3.161). A later
payroll now pays what the owner holds above the filled seat's
current-wage reserve, oldest claim first; the remainder stays
recorded on the ad. Exact purse deduction, no mint, owner never
negative, current wage protected, books record the partial.

Diagnosis (seed42 welfare, 12 months): wallet poverty 45.83%
(11/24) beside income poverty 4.17% and employment 95.83%; palm /
orchard / apiary wage debts of 14-42 gold stood while creditors
held near-empty purses and owners held real gold below the
combined threshold. Allowance due was paid in full (35/35), so
the cap was not the binding root.

## Measured (12 months, no-tax + welfare)
- Seed42: welfare citizen wealth 672.72 -> 682.72 gold, treasury
  4456 -> 4446; wallet poverty held 45.83% / 27.27% (declared: no
  headline move), employment 95.83% / 90.91% held, arrears 0,
  silver conserved, decision-private similarity 9.09% < 15% held,
  certificate 39/43 (seed42 poverty gate still red).
- Seed11: fingerprints identical to V3.189 (cd856a56 / 045fff31),
  poverty 13.33% / 19.05%, employment 86.67% / 100%, certificate
  40/43, economy not certified, old similarity families still
  FAIL, official metric still احمد's decision.
- Rerun/resume identical in both seeds; market scenario silver
  conserved.

## Rejected by measurement this slice
Early private matching before payroll (crown V3.156 analogue):
fingerprints identical in seed11 and seed42 — existing private
vacancies were already filled; the empty-purse hires came from
newly constructed projects. Reverted in full.

## Tests
`v3190-partial-wage-debt` 9/9, `v3161-owner-liquidity` 6/6
(expectation updated to partial settlement), TypeScript clean,
build green, version gate V3.190.

## Next
Seed42 wallet-poverty root remains (spending/household drain and
owner wage debts months 10-12); family similarity roots; craft
cell founding; full 6x4x36 gate; احمد phone proof. Instinct alone
for now (Qwen/DeepSeek contact blocked, احمد 2026-12-13);
ChatGPT/Gemini tasking is parent/browser work.
