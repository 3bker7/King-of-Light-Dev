# Noor Al-Shaab — Firestore Security Rules (Prompt 8)

**The only candidate rules source is `firestore.rules` in this repo — STAGED, NOT PUBLISHED (`docs/audits/firestore-rules-release.json`, status `staged-unpublished`).** This document used to embed a copy-paste ruleset; that copy went stale (it still allowed any embassy party to flip agreement status and any signed-in client to raise host embassy payments) while `firestore.rules` was hardened, so the embedded copy was removed in V3.260 to stop anyone publishing the weak text by mistake. Never publish rules from this document; publishing `firestore.rules` wholesale is Ahmed's explicit decision, after reading back the live project rules and hash-matching them.

> **Rule of Completeness (Harden 0):** Every collection used by the client is enumerated below. No collection exists outside this table.

## Collection Access Matrix

| Collection Path | Read | Write | Key Invariants Enforced |
| :--- | :--- | :--- | :--- |
| `worldKingdoms/{uid}` | Any signed-in user | Owner `uid` only (`create`, `update`; no `delete`) | Exact gold is **forbidden** (`!('gold' in data)`). Only `goldBand in ['poor','mid','rich']`. `wx`/`wy` immutable after create. Bounded `nameAr` (<=40), `rulerName` (<=32), `reputation` (0..100), `population` (0..100000), `provincesCount` (0..6). |
| `worldCells/{cellKey}` | Any signed-in user | Authenticated user (`create` only; no `update`/`delete`) | Prevents position squatting: `cellKey == wx + '_' + wy`, `uid == request.auth.uid`, document must not already exist. |
| `cloudKingdoms/{uid}` | Owner `uid` only | Owner `uid` only (`create`, `update`, `delete`) | Self-regarding backup only; `saveJson` string <= 900,000 bytes; `totalMonths >= 0`; `updatedAt` number. |
| `worldBourse/current` | Any signed-in user | Signed-in user via **two** transaction shapes only | **(A) Volume increment:** `day`, `prices`, `inflationIndex` unchanged; each resource's `dailyBought`/`dailySold` increases monotonically (`next >= prev`), bounded ONLY by the anti-forgery sanity bound of 1,000,000,000 (10^9) per transaction — **no gameplay cap** (OPEN BOURSE, owner ruling 2026-12-06). **(B) Day roll:** `day == prev.day + 1`, all volumes reset to `0`, all 16 prices within Prompt 2 Level 2 bands `[max(1, floor(base*0.6)), ceil(base*1.6)]`. |
| `worldBourseVolumes/{dayUid}` | Owner `uid` only | Owner `uid` only (`create`, `update`) | Records each kingdom's daily traded volume per resource (`dayUid == day + '_' + uid`). Counts are bounded ONLY by the anti-forgery sanity bound of 1,000,000,000 (10^9) — the old **500 units per resource** daily cap is **abolished for everyone** (OPEN BOURSE, owner ruling 2026-12-06). |
| `worldPalace/current` | Any signed-in user | Signed-in user (`create`, `update` monotonic add only) | §16 dual-shape: v2 `silver` authoritative + `gold` mirror, legacy v1 `gold` converts x100. Fees flow IN only; v2 delta `<= 1100000` silver. Legacy shape refused once v2. |
| `marketListings/{listingId}` | Any signed-in user | Seller (`create`/`update`/`delete`) OR Buyer (`update` qty decrease + seller-claim credit, same tx) | §16: v2 `unitPriceSilver` whole silver in `[1, basePrice * 10]`, `unitPrice` equal mirror; legacy v1 `unitPrice` gold keeps value x100. Version/resource/dates immutable on edit; buyer diff is `qty` only and claim rise is bounded to the sale split. |
| `marketClaims/{uid}` | Owner `uid` only (or buyer tx read) | Signed-in buyer (`create`/`update` monotonic) OR Owner `uid` (zero on collect) | §16 dual-shape: v2 `pendingSilver` + `pendingGold` mirror; legacy v1 `pendingGold` gold x100, refused once v2. Buyer delta `<= 22000000` silver. |
| `marketReceipts/{receiptId}` | Any signed-in user | Signed-in actor (`create` only; no `update`/`delete`) | §17 permanent idempotent receipt: id = kind+actor+idempotencyKey, exact split, and every money/stock movement cross-checked before/after in the same transaction. |
| `marketLedger/{uid}` | Any signed-in user | Receipt actor/seller tx only | §17 aggregated ledger: proven wallet + lifetime totals, writable only as a fresh receipt's exact delta; wallet conservation invariant. |
| `marketEscrow/{uid}_{resource}` | Any signed-in user | Receipt actor/seller tx only | §17 stock escrow: available vs listed qty, writable only as a fresh receipt's exact delta; listing unowned stock refused. |
| `marketStats/{day}` | Any signed-in user | Signed-in user (`create`/`update` monotonic volume add inside buy tx) | §16 dual-shape largest sale (`largestSaleAmountSilver` + mirror; legacy gold x100). `totalVolume` monotonic, delta `<= 10000`. |
| `embassyAgreements/{agreementId}` | Parties only (`get`/`list`) | Actor-bound transitions only (no `delete`) | Guest creates `pending` unsettled zero-arrears; host only accepts/rejects; `priceSettled` flips only with the exact host payment in the same transaction; fee arrears reset to 0 only with the palace fee rise in the same transaction, otherwise arrears step exactly +1 with status matching arrears (3 dissolved, 2 suspended). Allocation/hosting consideration — land ownership does not transfer. |
| `embassyPayments/{uid}` | Targeted `get` only; `list` closed | Guest settlement rise bound to a specific agreement OR owner zero on collect | A rise lands ONLY as the exact `priceAgreed` of an agreement whose `priceSettled` flips in the same transaction (guest identity proven); only the host `uid` may zero `pendingGold` on collect. |
| `visaApplications/{visaId}` | Sender `fromUid` or Destination `toUid` | Sender `fromUid` (`create` with `status == 'granted'`); Destination `toUid` (`update` `granted -> received` only) | Prevents forging sender identity, tampering with `citizenSnapshot`, or replaying an already-received visa. |
| `worldNewsletter/{day}` | Any signed-in user | Signed-in user (`create` once per day only; immutable) | `lines` list length `1..7`, `day >= 0`, `day == string(data.day)`. |
| `devNews/{newsId}` | Any signed-in user | Developer account ONLY (`create`; no `update`/`delete`) | Broadcasts are immutable; `title` 1..80, `body` 1..500, `createdAt` int > 0, `authorEmail == request.auth.token.email == 'a7med3bker@gmail.com'`. |

---

## Candidate rules source

`firestore.rules` (repo root) is the single candidate text, hash-pinned in `docs/audits/firestore-rules-release.json` and checked by `scripts/check-rules-release.mjs` on every build. It is **STAGED, NOT PUBLISHED**: the live Firebase project's rules are uninspected and may differ, so no protection described here is live until Ahmed decides to publish and the published text is read back and hash-matched.

---

## OPEN BOURSE amendment — STAGED, NOT DEPLOYED (owner ruling 2026-12-06 15:06: «خلي البورصه مفتوحه انا عايز يكون فيه تلاعب وجشع من ملوك»)

**This amendment SUPERSEDES the DEVELOPER MODE amendment (owner ruling 2026-12-05 22:01, decision 109), which is withdrawn in full.** That amendment would have lifted the daily bourse cap only for the developer account (`a7med3bker@gmail.com`, bound 100,000, everyone else 500). The owner has now abolished the cap for EVERYONE: there is no developer distinction in bourse volume any more. (The `isDeveloper()` helper now present in the main rules block above was added for the §15 admin-console paths below — it grants no bourse distinction and touches no bourse bound.)

**Status: the live rules in the Firebase Console still enforce the old bounds until the owner re-publishes.** The rules block above ALREADY carries this amendment in full — to deploy it, paste the ENTIRE `firestore.rules` block above into **Firebase Console → Firestore Database → Rules** and publish. Do NOT treat the client change as the enforcement: the server side is the enforcement, and it is verified here, not trusted from the client.

**Rule:** the daily bourse volume cap (the old per-resource daily bound, and the developer-only higher bound staged before it) is ABOLISHED for every account. What remains is anti-forgery integrity, which no honest player can hit:

- `volumeDeltaBounded` (Shape A of `worldBourse/current`): monotonicity `next >= prev` is kept exactly; the per-transaction delta bound is now the sanity bound **1,000,000,000 (10^9)** for everyone — chosen astronomically so it can never bind real play (no kingdom can hold or afford 10^9 units in one transaction), while forged writes stay inside int64-safe territory.
- `worldBourseVolumes/{dayUid}` (section 5): each per-resource count range is now `0..1000000000` for everyone; the document shape checks (exact keys `uid`/`day`/`counts`/`updatedAt`, `uid == request.auth.uid`, `dayUid == day + '_' + uid`, `day >= 1`) are unchanged.
- Everything else is untouched: the Prompt 2 Level 2 price bands (`allBoursePricesValid` / `isValidPriceForResource`), the day-roll shape (day +1, volumes reset to 0, inflation index 20..400), market listing price bands, monotonic `marketClaims` / `embassyPayments` / `worldPalace` counters, and every other collection's rules.

**Matrix rows already updated above:** `worldBourse/current` Shape A — "each resource's `dailyBought`/`dailySold` increases monotonically, bounded only by the 10^9 anti-forgery sanity bound — no gameplay cap"; `worldBourseVolumes/{dayUid}` — "records daily volumes; counts bounded only by the 10^9 sanity bound — the old daily cap is abolished for everyone".

**Out of scope for this amendment:** no other collection changes. Market listings (20 per kingdom), embassies (4), visas (3/month) keep their caps for everyone including the developer — they are per-kingdom counts, not the bourse daily volume cap, and the owner's ruling does not cover them.

---

## §15. ADMIN CONSOLE + PROMO CODES amendment — HARDENED TEXT STAGED, **NOT YET PUBLISHED** (fix round 2026-12-08)

> **⚠️ PUBLISH REQUIRED — LIVE EXPLOIT UNTIL THEN.** The §15 text published
> 2026-12-06 20:54 is LIVE and exploitable by any signed-in player: mint
> arbitrary `source:'promo'` grants for themselves (no code redeemed, any
> reward), enumerate every promo code (`allow read` = get+list), and grief a
> code's `redeemedCount` to its cap with bare +1 updates (no claim needed).
> The rules block above now carries the hardened §15 that closes all three,
> but **editing this file closes nothing live**. The exploit closes only
> when the hardened block is published in the Firebase Console and verified
> live. Do not issue real promo codes before that publish + live test.

**Exact publish step (parent/browser stage — NOT done by the builder):**
1. Deploy/adopt the matching client first or together (deterministic promo
   grant id `promo_{code}_{uid}` + `promoCode` on the redeem audit entry).
   New client + old rules still redeems; old client + new rules fails
   redemption honestly (permission-denied), so publish rules only once the
   new client is the live one.
2. Firebase Console → project `king-of-light-5f457` → Firestore Database →
   Rules: replace the ENTIRE rules text with the `firestore.rules` block
   above (from `rules_version = '2';` to the final closing brace) and click
   **Publish**. One publish carries §15 hardening + OPEN BOURSE + §14.
3. Live-verify after publish: create a clearly-marked test code → redeem on
   a normal (non-developer) account → reward arrives once, repeat blocked,
   `redeemedCount` +1 → deactivate the test code. Denial cases (all must be
   permission-denied for a normal account, via direct Firestore writes, not
   the game UI): (a) arbitrary `source:'promo'` grant mint with no claim;
   (b) `codes` list/enumeration; (c) count-skipping transaction — claim +
   grant (+audit) created while omitting the `codes` `redeemedCount` +1
   update; (d) backdated `claimedAt` against an expired code; (e)
   future-dated `claimedAt` against a not-yet-started code. Only after the
   redeem sequence AND all five denials pass live may real codes be issued.

**What the hardening changes (blocks 15a–15e + helpers in the block above):**
- 15a `adminSubscriptions/{uid}` — developer write; owner reads own. Keys now
  also allow `promoProRevokedAt` (developer revocation of grant/code PRO).
- 15b `adminConfig/{docId}` — unchanged: signed-in read, developer writes
  `pricing`/`broadcast` only.
- 15c `adminGrants/{grantId}` — developer creates freely (powers kept);
  a PLAYER promo grant must be in the same transaction as a FRESH claim doc
  (`!exists` before + `existsAfter`), include the mandatory
  `redeemedCount` +1 step (`promoCountStepped`), carry `reward` EXACTLY equal to
  `codes/{promoCode}.reward`, target self, and use the deterministic id
  `promo_{code}_{uid}` (one claim can never mint a second grant doc).
  Target claims exactly once (claimedAt null → int, nothing else changes).
- 15d `adminLog/{entryId}` — developer writes/reads; a player redeem entry
  must ride the same fresh-claim transaction and name its `promoCode`.
- 15e `codes/{code}` — `allow get` for signed-in players (redeem a code you
  know), `allow list` developer-only (no enumeration). The `redeemedCount`
  +1 step requires a fresh claim in the same transaction, and claim
  creation requires that step (`getAfter(codes/{code}).redeemedCount ==
  get(codes/{code}).redeemedCount + 1`), so a count-skipping transaction
  is denied and the cap cannot be bypassed by omitting the update.
  (Correction, fix round 2: the earlier text here claimed that from the
  cap re-check alone — that was false, because nothing forced the count
  to move.) Claim creation also re-checks active + cap
  (`redeemedCount < maxRedemptions`) and the window against SERVER time
  (`request.time.toMillis()`), never the client-supplied `claimedAt`, so
  backdating/future-dating `claimedAt` cannot move the window.

**Notes:**
- Suspension semantics: `adminSubscriptions/{uid}.suspended == true` — the
  suspended client shows the notice and its online trade/market handlers
  refuse; it is an account-state flag, not a save deletion.
- Spark budget: bounded listeners (player 4, dashboard 6 while open),
  capped windows; kingdoms fetch-on-open/refresh only.

---

## §16. MARKET SILVER amendment — STAGED TEXT, **NOT PUBLISHED** (2026-12-09)

The shared market settled in GOLD while every local price is SILVER
(`BASE_BUY_PRICES` 1..220 silver), so a silver-scale listing number was
charged 100x. Currency version 2 settles the shared market in integer
silver (`src/net/marketCurrency.ts` is the client law):

- **v1 (legacy, no `currencyVersion`)**: amounts are gold; reading
  converts x100 exactly. Listings, claims, palace, and stats keep
  their full value — nothing is repriced or rounded away.
- **v2 (`currencyVersion == 2`)**: `unitPriceSilver` / `pendingSilver`
  / `silver` / `largestSaleAmountSilver` are authoritative; the legacy
  field is a dual-written mirror (listing: equal number; balances:
  `floor(silver/100)`, enforced as `gold*100 <= silver < (gold+1)*100`).
- **Ambiguity is refused, never guessed**: unknown/future version, a
  `*Silver` field without v2, mirror mismatch, fractional/negative
  amounts read as corrupt in the client and fail the rules shapes.
- **Old client safety**: legacy shape writes are accepted only while
  the doc is still v1. A buyer qty-decrease must credit the seller
  claim in the same transaction, bounded to the sale split
  (`buyerClaimCreditOk`), and against a v2 listing the claim
  after-state must be v2 — so an old gold-settling client is denied
  atomically instead of settling 100x wrong or wiping a v2 balance.
- **Publish order (parent/browser stage — NOT done here)**: publish
  these rules FIRST (dual-shape accepts both clients), then ship the
  v2 client. The reverse order fails honestly: the old rules'
  `hasOnly` key lists reject v2 claim/palace/stats writes, so buys
  would be permission-denied with nothing deducted. Do not publish
  from this sandbox; live verification (legacy listing buy, v2 buy,
  old-shape denial against v2) is owed after publish.
- Embassy payments, visas, and PRO/promo (§15) are untouched: they
  remain gold-denominated by their own contracts.


## §17. MARKET RECEIPTS + LEDGER + ESCROW amendment — STAGED TEXT, **NOT PUBLISHED** (2026-12-12, V3.93 dev only)

Defects fixed: buy/collect had no permanent receipt (a network retry
could buy twice; an interrupted collect zeroed the claim and lost
the money), and ownership / buyer money were client-asserted
(listings needed no proven stock, buys no proven silver; seller
edit could even raise listing qty). The client law is
`src/net/marketReceipts.ts` + `src/net/worldMarket.ts`:

- **Permanent idempotent receipts** (`marketReceipts/{kind}_{actorUid}_{key}`,
  create-only): the caller persists the idempotency key BEFORE the
  first attempt; every mutation (deposit/withdraw silver, deposit/
  withdraw stock, list, cancel, buy, collect) mints its receipt in
  the SAME transaction as the movement. Retry / lost response /
  reload re-reads the same receipt and executes nothing twice;
  local apply is exactly-once by receipt id
  (`appliedMarketReceiptIds` ring in the save), and unapplied
  receipts are recovered on market refresh.
- **Trusted aggregated ledger** (`marketLedger/{uid}`): proven
  wallet + lifetime totals, updated atomically with each receipt
  and delta-checked by rules against that receipt. A buy debits
  the wallet; collect credits it; withdraw pays the treasury.
  Trust rests on server-enforced aggregates + permanent receipts,
  never on a client hash alone (the local bourse book moved from
  FNV-1a to SHA-256 + aggregated totals in the same version).
- **Proven stock** (`marketEscrow/{uid}_{resource}`): listing debits
  available->listed, buy consumes listed, cancel/expire returns
  listed->available, withdraw pays the warehouse. Listing qty is
  immutable on seller edit; listings are never deleted (cancel/buy
  set qty 0 with the receipt id, which rules can link).
- **Monopoly stays legal**: no volume cap, no anti-monopoly rule;
  cornering executes in full at the listed price. Only forgery is
  rejected: unbacked money/stock, replay, split tampering,
  self-buy, qty minting.
- **Honest Firestore limit**: a deposit's ORIGIN (local treasury
  silver / warehouse stock) remains client-asserted — the local
  simulation save is client-owned and rules cannot audit it.
  Deposits are receipted, bounded and exactly-once locally;
  everything after deposit is conserved by rules. Legacy listings
  without an escrow doc settle receipt-only during migration;
  sellers should cancel + relist to gain escrow backing.
- **Publish order / impact (parent/browser stage — NOT done here)**:
  these rules are stricter than the live ones. Until published,
  the V3.93 dev client's market mutations fail closed
  (permission-denied, nothing deducted locally). Publishing them
  makes the OLD public client (V0.06) fail closed on market
  mutations too — no money or stock is lost either way, but the
  public market stops until the public sync carries V3.93. Publish
  only on the owner's word, ideally together with that sync, then
  live-verify: deposit, list, buy, collect, cancel, retry-after-
  lost-response, and a forged-write denial.
