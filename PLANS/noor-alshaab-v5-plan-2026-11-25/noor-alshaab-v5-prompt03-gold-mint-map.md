# v5 Prompt 3 — Gold-mint map (preparation, NOT the prompt)

Prepared 2026-11-26 ~14:35 Africa/Cairo, from the local repo copy at HEAD
`53b2d75` ("feat: implement in-game clock and schedule display", 2026-11-26).
**Do NOT write Prompt 3 from this until Prompt 2 (prayer) is built and verified** —
master-plan order is 2 → 3, and Prompt 2's buff touches production gold paths
(prayer buff is resources-only by design, but its wiring sits next to these sites).

Purpose: Prompt 3 (gold audit, B4) must kill every "gold from nothing" source.
This map lists every place gold currently appears, with file:line on HEAD 53b2d75,
so the prompt can name each site exactly instead of waving at "the economy".

## 1. Minting from nothing — the hit list

| # | Site | Rate | Live / offline |
|---|------|------|----------------|
| M1 | `src/game/constants.ts:332,344,502,533` — `goldPerCycle` on 4 themes: restaurant 14, cafe 6, shop 4, hotel 9 | per production cycle (cycleSeconds 60–120) | both |
| M2 | `src/game/production.ts:363-366` (shop, converts 1 surplus food → gold) and `:386-390` (generic: any theme with `goldPerCycle`, after inputs consumed) — `nextGold += gain`, aura-multiplied | same rates as M1 | live |
| M3 | `src/game/save.ts:490-516` `creditServiceGold` + `:574-578` (no-input producers), `:616-620` (input consumers), `:643+` (shop phase 3) — offline replay of the same mint, × cycles elapsed; private-owned cubes split 90% owner wealth / 10% tax to treasury | same rates × cycles | offline |
| M4 | `src/game/economy.ts:207` — bourse SELL: `gold += actualQty * unitSellPrice`. No buyer, no payer: the market itself pays. (Buy side is the mirror sink: gold destroyed for resources.) | bourse price × qty, capped by daily cap | live |
| M5 | `src/game/gameState.ts:730` — objective rewards: `gold += obj.rewardGold`. Totals 120 gold, one-off: build_sea 20, build_farm 20, hold_30_food 30, reach_60_satisfaction 50 (`constants.ts:701-709`; level-2 objectives pay 0). Already has a ledger entry (`appendLedger`, 'objective', `:731-738`) — the only mint that is already logged. | 120 total, once | live |

M1–M3 are the 15,000-gold anecdote: a hotel alone mints 9 gold / 90 s cycle,
forever, with no customer ever paying. M4 is the same hole through the bourse.

## 2. Already-clean transfers (do NOT redesign — extend their pattern)

- **Citizen food spending** `src/game/spending.ts:326`: `deductSequentially(payers, due)` → `nextGold += paid`. Real payer wealth → treasury. Provenance-clean.
- **Citizen leisure spending** `spending.ts:395,400`: 70% to venue owner wealth, 30% sink; ownerless venue → treasury. Real transfer + explicit sink.
- **Bank loan repayments** `src/game/bank.ts:222,255`: `palaceOfPeople.gold += due` — repayment from a named borrower (verify in Prompt 3 that the borrower's side is actually debited, not just the palace credited).
- **Taxes/grants** `src/game/monthlyProcessor.ts:310,325`: tax withheld minus grants paid — netted transfers, already in the monthly pipeline.

## 3. Open questions Prompt 3 must settle (not assumed here)

1. **Bank bot** `bank.ts:347` `peoplesBank.gold += proceeds` — bot trades on the bourse; if its sells go through M4's payer-less sell, the bot is also minting. Prompt 3 must trace one bot trade end-to-end.
2. **Bourse buyer identity** — who pays when the king sells (M4), and who is paid when he buys? Needs a named counterparty (citizens' wealth? other rulers? bank portfolio?) or an explicit sink/source rule.
3. **Objective rewards (M5)** — keep as a deliberate, logged, one-off grant (a "royal grant" with a named source: the crown's starting endowment), or remove? Only 120 gold; the decision is about principle, not magnitude.
4. **Starting endowment** — `gameState.ts:327` `STARTING_GOLD`, palace 1000 / bank 5000 (`:373,376`). Seed money is legitimate only if the ledger opens with it as an explicit opening balance.
5. **Aura bonus** multiplies mint rates (M2/M3) — after the mint is replaced by real payments, the aura must multiply the *payment*, not conjure extra gold.

## 4. Verification notes for whoever writes Prompt 3

- The live (production.ts) and offline (save.ts) mint paths are **duplicates of the same
  logic** — Prompt 3 must fix both or the offline path re-opens the hole (offline cap
  is 90 game days under the v5 clock, so the offline mint is the bigger leak).
- Shop gold is gated on surplus food (production.ts:359-362, save.ts phase 3) — the
  food is genuinely consumed, so the *payment* side has a real cost; only the gold
  side lacks a payer. That makes the shop the easiest first conversion: paying
  customers already exist in spending.ts.
- Do not touch `prayerBonusPool` (Prompt 2, resources-only) — it is intentionally
  excluded from gold, and Prompt 3 must keep that exclusion.
