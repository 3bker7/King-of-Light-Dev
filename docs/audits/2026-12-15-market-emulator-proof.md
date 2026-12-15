# Market emulator proof — 2026-12-15

Two-account Firestore emulator test of the staged capped market
ingress rules (V3.284). Local demo project only: nothing was
published to Firebase, the client flag `SHARED_MARKET_INGRESS_CLOSED`
stays `true`, `marketOpen` stays `false`, public stays V0.07.

## Result: 20/20

Script: `tests/emulator/market-two-account-test.mjs`
(firebase-tools 13.29.1, Temurin JRE 21, `@firebase/rules-unit-testing`,
project `demo-noor-market`, rules loaded from this repo's
`firestore.rules`).

- Deposit inside cap succeeds: silver 1000 (net 950, palace fee 50),
  silver 7500 exactly at the daily cap, stock 100 wood, stock 240
  exactly at the daily cap.
- Above cap refused: day total 7520 silver, day total 260 stock.
- Same-day repeat cannot double: second silver and stock deposits
  after reaching the cap are refused.
- Privacy: account B cannot read account A's deposit ledger, wallet,
  escrow, claim, or receipt; A can read its own deposit ledger.
- Exit/trade stays open end to end: list 50 wood from escrow, B buys
  10 (seller claim +95, palace +5), A collects 95, A cancels the
  remaining 40 back to escrow, A withdraws the full wallet (1045)
  and the full escrow (85).

## Defect found and fixed by this proof

The first emulator run denied **every** market receipt
(9/20, all receipt creates permission-denied). Cause: each receipt
branch re-checked every companion document's shape and delta with
`get`/`getAfter`/`existsAfter`, exceeding the Firestore rules
access-call limit, so the whole create was denied. The companion
documents already enforce their exact shape and delta against the
fresh receipt on their own create/update.

Fix in `firestore.rules`: a receipt branch now only links its
companion documents by `lastReceiptId` (one `getAfter` each),
forcing them to land in the same transaction, while exact
shape/delta enforcement stays on each companion document. The buy
branch still reads the listing's seller/resource/price, which no
companion document can prove against the receipt. Market stats
linkage was dropped from the buy receipt (stats still require a
fresh buy receipt when written; omitting stats only undercounts
statistics, it cannot move money or stock).

## Still required before opening

1. Ahmed's explicit decision to publish the staged Firebase
   rules/indexes, with the effect on public V0.07 stated.
2. Read back the published rules and hash-match them to this repo.
3. Flip the client ingress flag only after 1–2, then Ahmed's phone
   proof with two real accounts.
