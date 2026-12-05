# Audit inspection box (صندوق الفحص) — Noor Al-Shaab mega audit 2026-11-29

Reusable harnesses built for the mega audit. **None of them modify game source.**
Run everything with `bun` from `~/workspace/king-of-light-review`:

```bash
cd ~/workspace/king-of-light-review
bun tests/audit/<file>.ts
```

## Simulation harnesses (Workstream 1)

| File | What it does | How to re-run |
|---|---|---|
| `sim-mega.ts` | Five-kingdom mega simulation: 5 king personas (GREEDY/HONEST/DECEITFUL/KIND/FIRM) driving the game's own offline monthly path for 167 months (5,010 game days), different starting circumstances per kingdom. Prints trajectories, end states, similarity matrix, housing histograms, character dossiers, diversity stats. | `bun tests/audit/sim-mega.ts` (all five, sequential, ~25 min total). Single kingdom: `SIM_ONLY=KIND bun tests/audit/sim-mega.ts`. ⚠️ Engine nondeterminism: the offline path uses unseeded `Math.random` (no seed hook exists), so two runs of the same kingdom diverge at citizen level — invariants (gold conservation, population identity) are the stable checks. |
| `sim-crisis.ts` | Crisis probes on a mature kingdom: (a) 90-day offline return, (b) 6-month famine with food production stripped. | `bun tests/audit/sim-crisis.ts` |
| `sim-difficulty.ts` | Difficulty-curve probe: five personas + CARELESS (no actions) for 60 months recording first-occurrence month of each pressure, plus a day-level real-TICK probe of a fresh careless kingdom (30 days). Raw log: `~/workspace/goals/noor-al-shaab-game-design/hidden_files/sim-difficulty-raw.log`. | `bun tests/audit/sim-difficulty.ts` |
| `sim-extract.py` | Small python helper used to extract/summarize sim output. | `python3 tests/audit/sim-extract.py` |

## Red-team harnesses (Workstream 3)

| File | What it attacks |
|---|---|
| `red-01-save-tamper.ts` | Save tampering: forged gold/warehouse/citizens/prices/bank fields → hydrate → accepted values. |
| `red-02-hydrate-fuzz.ts` | Hostile structures: `__proto__`, deep nesting, 100k junk arrays, forged cubes, forged `visualSelection`/ownership, forged trusts. |
| `red-02b-estates-valid.ts` | Schema-valid forged estates/graves: double-settlement and payout attempts. |
| `red-03-economy-loops.ts` | Legitimate-action minting loops: cloud-sync claims, market stock returns/purchases, visa arrivals, bourse round-trips, tax toggling. |
| `red-03b-transfer-abuse.ts` | `transferGold` abuse battery (10 cases — all repelled at audit time). |
| `red-04-clock-offline.ts` | Clock/offline attacks: 10-year absence, rollback, forged `day`/`totalMonths`/`lastSavedAt` chaining. |
| `red-05-dos.ts` | Population-forgery DoS timing (1k/10k/100k citizens, `population = Infinity` hang — **run with a timeout**, e.g. `timeout 60 bun tests/audit/red-05-dos.ts`). |

Findings that these harnesses produced live in
`~/workspace/goals/noor-al-shaab-game-design/files/mega-audit-2026-11-29/`
(`REPORT.md` + `findings-sim.md` / `findings-text.md` / `findings-redteam.md` / `findings-systems.md`).
