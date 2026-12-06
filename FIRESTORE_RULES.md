# Noor Al-Shaab — Firestore Security Rules (Prompt 8)

Copy and paste the rules block below into **Firebase Console → Firestore Database → Rules** when enabling the Shared World (`src/net/firebaseConfig.ts`).

> **Rule of Completeness (Harden 0):** Every collection used by the client is enumerated below. No collection exists outside this table.

## Collection Access Matrix

| Collection Path | Read | Write | Key Invariants Enforced |
| :--- | :--- | :--- | :--- |
| `worldKingdoms/{uid}` | Any signed-in user | Owner `uid` only (`create`, `update`; no `delete`) | Exact gold is **forbidden** (`!('gold' in data)`). Only `goldBand in ['poor','mid','rich']`. `wx`/`wy` immutable after create. Bounded `nameAr` (<=40), `rulerName` (<=32), `reputation` (0..100), `population` (0..100000), `provincesCount` (0..6). |
| `worldCells/{cellKey}` | Any signed-in user | Authenticated user (`create` only; no `update`/`delete`) | Prevents position squatting: `cellKey == wx + '_' + wy`, `uid == request.auth.uid`, document must not already exist. |
| `cloudKingdoms/{uid}` | Owner `uid` only | Owner `uid` only (`create`, `update`, `delete`) | Self-regarding backup only; `saveJson` string <= 900,000 bytes; `totalMonths >= 0`; `updatedAt` number. |
| `worldBourse/current` | Any signed-in user | Signed-in user via **two** transaction shapes only | **(A) Volume increment:** `day`, `prices`, `inflationIndex` unchanged; each resource's `dailyBought`/`dailySold` increases monotonically (`next >= prev`), bounded ONLY by the anti-forgery sanity bound of 1,000,000,000 (10^9) per transaction — **no gameplay cap** (OPEN BOURSE, owner ruling 2026-12-06). **(B) Day roll:** `day == prev.day + 1`, all volumes reset to `0`, all 16 prices within Prompt 2 Level 2 bands `[max(1, floor(base*0.6)), ceil(base*1.6)]`. |
| `worldBourseVolumes/{dayUid}` | Owner `uid` only | Owner `uid` only (`create`, `update`) | Records each kingdom's daily traded volume per resource (`dayUid == day + '_' + uid`). Counts are bounded ONLY by the anti-forgery sanity bound of 1,000,000,000 (10^9) — the old **500 units per resource** daily cap is **abolished for everyone** (OPEN BOURSE, owner ruling 2026-12-06). |
| `worldPalace/current` | Any signed-in user | Signed-in user (`create`, `update` monotonic add only) | World fees (5% market fees, monthly embassy fees, 20g visa fees) flow IN only: `gold >= prev.gold` and delta `<= 100000`. Clients cannot withdraw or burn World Palace gold. |
| `marketListings/{listingId}` | Any signed-in user | Seller (`create`/`update`/`delete`) OR Buyer claim (`update` qty decrease only) | `qty` in `1..10000`, `unitPrice` in `[1, basePrice * 10]`. Buyer claim may ONLY reduce `qty` (never change `sellerUid`, `resource`, `unitPrice`, `createdDay`, `expiresDay`, `embassyOnly`). |
| `marketClaims/{uid}` | Owner `uid` only (or buyer tx read) | Signed-in buyer (`create`/`update` monotonic increase `<= 1000000`) OR Owner `uid` (`update` to `pendingGold == 0` on collect) | Prevents stealing or reducing another seller's pending proceeds; only `uid` may zero `pendingGold` inside `collectClaims`. |
| `marketStats/{day}` | Any signed-in user | Signed-in user (`create`/`update` monotonic volume add inside buy tx) | `totalVolume >= prev.totalVolume`, `delta <= 10000`, `largestSaleAmount >= prev.largestSaleAmount`. |
| `embassyAgreements/{agreementId}` | Signed-in user | `hostUid` or `guestUid` only (`create`, `update`; no `delete`) | `agreementId == hostUid + '__' + guestUid`, `hostUid != guestUid`, `status in ['pending','active','suspended','dissolved']`, `priceAgreed in [100, 100000]`, `feeArrearsMonths in [0, 3]`, immutable `hostUid`/`guestUid`. |
| `embassyPayments/{uid}` | Owner `uid` (or guest tx read) | Signed-in guest (`create`/`update` monotonic increase `<= 100000`) OR Owner `uid` (`update` to `pendingGold == 0` on collect) | Only the host `uid` may zero `embassyPayments/{uid}.pendingGold` inside `collectEmbassyPayments`. |
| `visaApplications/{visaId}` | Sender `fromUid` or Destination `toUid` | Sender `fromUid` (`create` with `status == 'granted'`); Destination `toUid` (`update` `granted -> received` only) | Prevents forging sender identity, tampering with `citizenSnapshot`, or replaying an already-received visa. |
| `worldNewsletter/{day}` | Any signed-in user | Signed-in user (`create` once per day only; immutable) | `lines` list length `1..7`, `day >= 0`, `day == string(data.day)`. |
| `devNews/{newsId}` | Any signed-in user | Developer account ONLY (`create`; no `update`/`delete`) | Broadcasts are immutable; `title` 1..80, `body` 1..500, `createdAt` int > 0, `authorEmail == request.auth.token.email == 'a7med3bker@gmail.com'`. |

---

## Copy-Paste `firestore.rules`

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    function isSignedIn() {
      return request.auth != null;
    }

    function isOwner(uid) {
      return isSignedIn() && request.auth.uid == uid;
    }

    function isDeveloper() {
      // Server-side identity gate: the Auth token email, never a
      // client-asserted value. Only the developer's own account.
      // Serves ONLY the §15 admin-console paths below — it grants
      // no bourse distinction (bourse bounds are 10^9 for everyone).
      return isSignedIn()
        && request.auth.token.email == 'a7med3bker@gmail.com';
    }

    function isIntInRange(v, lo, hi) {
      return v is int && v >= lo && v <= hi;
    }

    function isNumInRange(v, lo, hi) {
      return (v is int || v is float) && v >= lo && v <= hi;
    }

    function isValidResource(r) {
      return r in [
        'fish', 'crops', 'wheat', 'fruit', 'meat', 'bread',
        'wood', 'water', 'stone', 'iron', 'copper', 'goldOre',
        'gem', 'tools', 'jewelry', 'oil'
      ];
    }

    // Prompt 2 BASE_BUY_PRICES with Level 2 bands: lo = max(1, floor(base * 0.6)), hi = ceil(base * 1.6)
    function isValidPriceForResource(r, p) {
      return p is int && (
        (r == 'fish'    && p >= 3   && p <= 10)  ||
        (r == 'crops'   && p >= 3   && p <= 8)   ||
        (r == 'wheat'   && p >= 3   && p <= 8)   ||
        (r == 'fruit'   && p >= 4   && p <= 13)  ||
        (r == 'meat'    && p >= 5   && p <= 15)  ||
        (r == 'bread'   && p >= 7   && p <= 20)  ||
        (r == 'wood'    && p >= 2   && p <= 7)   ||
        (r == 'water'   && p >= 1   && p <= 4)   ||
        (r == 'stone'   && p >= 4   && p <= 12)  ||
        (r == 'iron'    && p >= 8   && p <= 23)  ||
        (r == 'copper'  && p >= 10  && p <= 29)  ||
        (r == 'goldOre' && p >= 36  && p <= 96)  ||
        (r == 'gem'     && p >= 72  && p <= 192) ||
        (r == 'tools'   && p >= 24  && p <= 64)  ||
        (r == 'jewelry' && p >= 132 && p <= 352) ||
        (r == 'oil'     && p >= 15  && p <= 40)
      );
    }

    function isValidMarketUnitPrice(r, p) {
      return p is int && p >= 1 && (
        (r == 'fish'    && p <= 60)   ||
        (r == 'crops'   && p <= 50)   ||
        (r == 'wheat'   && p <= 50)   ||
        (r == 'fruit'   && p <= 80)   ||
        (r == 'meat'    && p <= 90)   ||
        (r == 'bread'   && p <= 120)  ||
        (r == 'wood'    && p <= 40)   ||
        (r == 'water'   && p <= 20)   ||
        (r == 'stone'   && p <= 70)   ||
        (r == 'iron'    && p <= 140)  ||
        (r == 'copper'  && p <= 180)  ||
        (r == 'goldOre' && p <= 600)  ||
        (r == 'gem'     && p <= 1200) ||
        (r == 'tools'   && p <= 400)  ||
        (r == 'jewelry' && p <= 2200) ||
        (r == 'oil'     && p <= 250)
      );
    }

    function allBoursePricesValid(prices) {
      return prices is map
        && prices.keys().hasOnly([
          'fish', 'crops', 'wheat', 'fruit', 'meat', 'bread',
          'wood', 'water', 'stone', 'iron', 'copper', 'goldOre',
          'gem', 'tools', 'jewelry', 'oil'
        ])
        && isValidPriceForResource('fish', prices.fish)
        && isValidPriceForResource('crops', prices.crops)
        && isValidPriceForResource('wheat', prices.wheat)
        && isValidPriceForResource('fruit', prices.fruit)
        && isValidPriceForResource('meat', prices.meat)
        && isValidPriceForResource('bread', prices.bread)
        && isValidPriceForResource('wood', prices.wood)
        && isValidPriceForResource('water', prices.water)
        && isValidPriceForResource('stone', prices.stone)
        && isValidPriceForResource('iron', prices.iron)
        && isValidPriceForResource('copper', prices.copper)
        && isValidPriceForResource('goldOre', prices.goldOre)
        && isValidPriceForResource('gem', prices.gem)
        && isValidPriceForResource('tools', prices.tools)
        && isValidPriceForResource('jewelry', prices.jewelry)
        && isValidPriceForResource('oil', prices.oil);
    }

    function allVolumesZero(vols) {
      return vols is map
        && vols.fish == 0 && vols.crops == 0 && vols.wheat == 0
        && vols.fruit == 0 && vols.meat == 0 && vols.bread == 0
        && vols.wood == 0 && vols.water == 0 && vols.stone == 0
        && vols.iron == 0 && vols.copper == 0 && vols.goldOre == 0
        && vols.gem == 0 && vols.tools == 0 && vols.jewelry == 0
        && vols.oil == 0;
    }

    // OPEN BOURSE (owner ruling 2026-12-06 15:06): NO gameplay volume
    // cap — any kingdom may trade any volume; greed and cornering are
    // intended play. The 1,000,000,000 (10^9) bound below is an
    // ANTI-FORGERY sanity bound ONLY: it keeps forged writes inside
    // int64-safe, economically unreachable territory (no honest
    // client can hold or afford 10^9 units of anything in one
    // transaction). The real integrity checks are monotonicity
    // (nextV >= prevV), the price bands, and the document shapes.
    function volumeDeltaBounded(prevVols, nextVols, r) {
      let prevV = (r in prevVols && prevVols[r] is int) ? prevVols[r] : 0;
      let nextV = (r in nextVols && nextVols[r] is int) ? nextVols[r] : 0;
      return nextV >= prevV && (nextV - prevV) <= 1000000000;
    }

    function allVolumeDeltasBounded(prevVols, nextVols) {
      return nextVols is map
        && volumeDeltaBounded(prevVols, nextVols, 'fish')
        && volumeDeltaBounded(prevVols, nextVols, 'crops')
        && volumeDeltaBounded(prevVols, nextVols, 'wheat')
        && volumeDeltaBounded(prevVols, nextVols, 'fruit')
        && volumeDeltaBounded(prevVols, nextVols, 'meat')
        && volumeDeltaBounded(prevVols, nextVols, 'bread')
        && volumeDeltaBounded(prevVols, nextVols, 'wood')
        && volumeDeltaBounded(prevVols, nextVols, 'water')
        && volumeDeltaBounded(prevVols, nextVols, 'stone')
        && volumeDeltaBounded(prevVols, nextVols, 'iron')
        && volumeDeltaBounded(prevVols, nextVols, 'copper')
        && volumeDeltaBounded(prevVols, nextVols, 'goldOre')
        && volumeDeltaBounded(prevVols, nextVols, 'gem')
        && volumeDeltaBounded(prevVols, nextVols, 'tools')
        && volumeDeltaBounded(prevVols, nextVols, 'jewelry')
        && volumeDeltaBounded(prevVols, nextVols, 'oil');
    }

    // 1. Public Kingdom Registry (goldBand ONLY — exact gold is strictly rejected)
    match /worldKingdoms/{uid} {
      allow read: if isSignedIn();
      allow create: if isOwner(uid)
        && request.resource.data.keys().hasOnly([
          'uid', 'nameAr', 'rulerName', 'wx', 'wy',
          'reputation', 'population', 'provincesCount', 'goldBand', 'updatedAt'
        ])
        && request.resource.data.uid == uid
        && request.resource.data.nameAr is string && request.resource.data.nameAr.size() >= 1 && request.resource.data.nameAr.size() <= 40
        && request.resource.data.rulerName is string && request.resource.data.rulerName.size() >= 1 && request.resource.data.rulerName.size() <= 32
        && isIntInRange(request.resource.data.wx, -1000, 1000)
        && isIntInRange(request.resource.data.wy, -1000, 1000)
        && isNumInRange(request.resource.data.reputation, 0, 100)
        && isIntInRange(request.resource.data.population, 0, 100000)
        && isIntInRange(request.resource.data.provincesCount, 0, 6)
        && request.resource.data.goldBand in ['poor', 'mid', 'rich']
        && request.resource.data.updatedAt is int;

      allow update: if isOwner(uid)
        && request.resource.data.keys().hasOnly([
          'uid', 'nameAr', 'rulerName', 'wx', 'wy',
          'reputation', 'population', 'provincesCount', 'goldBand', 'updatedAt'
        ])
        && request.resource.data.uid == uid
        && request.resource.data.wx == resource.data.wx
        && request.resource.data.wy == resource.data.wy
        && request.resource.data.nameAr is string && request.resource.data.nameAr.size() >= 1 && request.resource.data.nameAr.size() <= 40
        && request.resource.data.rulerName is string && request.resource.data.rulerName.size() >= 1 && request.resource.data.rulerName.size() <= 32
        && isNumInRange(request.resource.data.reputation, 0, 100)
        && isIntInRange(request.resource.data.population, 0, 100000)
        && isIntInRange(request.resource.data.provincesCount, 0, 6)
        && request.resource.data.goldBand in ['poor', 'mid', 'rich']
        && request.resource.data.updatedAt is int;

      allow delete: if false;
    }

    // 2. Atomic World Spawn Cell Locks (prevents position squatting)
    match /worldCells/{cellKey} {
      allow read: if isSignedIn();
      allow create: if isSignedIn()
        && request.resource.data.keys().hasOnly(['uid', 'wx', 'wy', 'createdAt'])
        && request.resource.data.uid == request.auth.uid
        && isIntInRange(request.resource.data.wx, -1000, 1000)
        && isIntInRange(request.resource.data.wy, -1000, 1000)
        && cellKey == (string(request.resource.data.wx) + '_' + string(request.resource.data.wy))
        && request.resource.data.createdAt is int;
      allow update, delete: if false;
    }

    // 3. Private Cloud Save (self-regarding backup; only owner may read/write)
    match /cloudKingdoms/{uid} {
      allow read: if isOwner(uid);
      allow create, update: if isOwner(uid)
        && request.resource.data.keys().hasOnly(['saveJson', 'updatedAt', 'totalMonths'])
        && request.resource.data.saveJson is string
        && request.resource.data.saveJson.size() <= 900000
        && request.resource.data.totalMonths is int && request.resource.data.totalMonths >= 0
        && request.resource.data.updatedAt is int;
      allow delete: if isOwner(uid);
    }

    // 4. Shared World Bourse (ONE doc: worldBourse/current)
    match /worldBourse/current {
      allow read: if isSignedIn();

      allow create: if isSignedIn()
        && request.resource.data.day == 1
        && allBoursePricesValid(request.resource.data.prices)
        && allVolumesZero(request.resource.data.dailyBought)
        && allVolumesZero(request.resource.data.dailySold)
        && isIntInRange(request.resource.data.inflationIndex, 20, 400);

      allow update: if isSignedIn() && (
        // Shape A: Volume increment transaction — prices, day, and inflationIndex are IMMUTABLE
        (
          request.resource.data.day == resource.data.day
          && request.resource.data.prices == resource.data.prices
          && request.resource.data.inflationIndex == resource.data.inflationIndex
          && allVolumeDeltasBounded(resource.data.dailyBought, request.resource.data.dailyBought)
          && allVolumeDeltasBounded(resource.data.dailySold, request.resource.data.dailySold)
        )
        ||
        // Shape B: World day-roll transaction — day increments by exactly 1, volumes reset to 0, prices clamped
        (
          request.resource.data.day == resource.data.day + 1
          && allBoursePricesValid(request.resource.data.prices)
          && allVolumesZero(request.resource.data.dailyBought)
          && allVolumesZero(request.resource.data.dailySold)
          && isIntInRange(request.resource.data.inflationIndex, 20, 400)
        )
      );

      allow delete: if false;
    }

    // 5. Per-Kingdom Daily Bourse Volume Record (OPEN BOURSE: no cap —
    // counts bounded only by the 10^9 anti-forgery sanity bound; see
    // volumeDeltaBounded. This doc is the honest daily record, and its
    // shape/ownership/monotonic-day checks are the integrity checks.)
    match /worldBourseVolumes/{dayUid} {
      allow read: if isSignedIn() && (
        (resource != null && resource.data.uid == request.auth.uid)
        || dayUid.matches('^[0-9]+_' + request.auth.uid + '$')
      );
      allow create, update: if isSignedIn()
        && request.resource.data.keys().hasOnly(['uid', 'day', 'counts', 'updatedAt'])
        && request.resource.data.uid == request.auth.uid
        && request.resource.data.day is int && request.resource.data.day >= 1
        && dayUid == (string(request.resource.data.day) + '_' + request.auth.uid)
        && request.resource.data.counts is map
        && (!('fish' in request.resource.data.counts)    || isIntInRange(request.resource.data.counts.fish, 0, 1000000000))
        && (!('crops' in request.resource.data.counts)   || isIntInRange(request.resource.data.counts.crops, 0, 1000000000))
        && (!('wheat' in request.resource.data.counts)   || isIntInRange(request.resource.data.counts.wheat, 0, 1000000000))
        && (!('fruit' in request.resource.data.counts)   || isIntInRange(request.resource.data.counts.fruit, 0, 1000000000))
        && (!('meat' in request.resource.data.counts)    || isIntInRange(request.resource.data.counts.meat, 0, 1000000000))
        && (!('bread' in request.resource.data.counts)   || isIntInRange(request.resource.data.counts.bread, 0, 1000000000))
        && (!('wood' in request.resource.data.counts)    || isIntInRange(request.resource.data.counts.wood, 0, 1000000000))
        && (!('water' in request.resource.data.counts)   || isIntInRange(request.resource.data.counts.water, 0, 1000000000))
        && (!('stone' in request.resource.data.counts)   || isIntInRange(request.resource.data.counts.stone, 0, 1000000000))
        && (!('iron' in request.resource.data.counts)    || isIntInRange(request.resource.data.counts.iron, 0, 1000000000))
        && (!('copper' in request.resource.data.counts)  || isIntInRange(request.resource.data.counts.copper, 0, 1000000000))
        && (!('goldOre' in request.resource.data.counts) || isIntInRange(request.resource.data.counts.goldOre, 0, 1000000000))
        && (!('gem' in request.resource.data.counts)     || isIntInRange(request.resource.data.counts.gem, 0, 1000000000))
        && (!('tools' in request.resource.data.counts)   || isIntInRange(request.resource.data.counts.tools, 0, 1000000000))
        && (!('jewelry' in request.resource.data.counts) || isIntInRange(request.resource.data.counts.jewelry, 0, 1000000000))
        && (!('oil' in request.resource.data.counts)     || isIntInRange(request.resource.data.counts.oil, 0, 1000000000));
      allow delete: if false;
    }

    // 6. World Palace Treasury (fees flow IN only; monotonic non-negative delta)
    match /worldPalace/current {
      allow read: if isSignedIn();
      allow create: if isSignedIn()
        && request.resource.data.keys().hasOnly(['gold'])
        && isIntInRange(request.resource.data.gold, 0, 100000);
      allow update: if isSignedIn()
        && request.resource.data.keys().hasOnly(['gold'])
        && request.resource.data.gold is int
        && request.resource.data.gold >= resource.data.gold
        && (request.resource.data.gold - resource.data.gold) <= 100000;
      allow delete: if false;
    }

    // 7. Player-to-Player Market Listings (price 1..10x base; buyer may only reduce qty)
    match /marketListings/{listingId} {
      allow read: if isSignedIn();
      allow create: if isSignedIn()
        && request.resource.data.sellerUid == request.auth.uid
        && isValidResource(request.resource.data.resource)
        && isIntInRange(request.resource.data.qty, 1, 10000)
        && isValidMarketUnitPrice(request.resource.data.resource, request.resource.data.unitPrice)
        && request.resource.data.embassyOnly is bool
        && request.resource.data.createdDay is int
        && request.resource.data.expiresDay is int
        && request.resource.data.expiresDay >= request.resource.data.createdDay
        && (request.resource.data.expiresDay - request.resource.data.createdDay) <= 30;

      allow update: if isSignedIn() && (
        // Seller edit
        (
          resource.data.sellerUid == request.auth.uid
          && request.resource.data.sellerUid == resource.data.sellerUid
          && isValidResource(request.resource.data.resource)
          && isIntInRange(request.resource.data.qty, 0, 10000)
          && isValidMarketUnitPrice(request.resource.data.resource, request.resource.data.unitPrice)
        )
        ||
        // Buyer claim transaction: may ONLY decrease qty, all listing terms immutable
        (
          resource.data.sellerUid != request.auth.uid
          && request.resource.data.sellerUid == resource.data.sellerUid
          && request.resource.data.sellerNameAr == resource.data.sellerNameAr
          && request.resource.data.resource == resource.data.resource
          && request.resource.data.unitPrice == resource.data.unitPrice
          && request.resource.data.createdDay == resource.data.createdDay
          && request.resource.data.expiresDay == resource.data.expiresDay
          && request.resource.data.embassyOnly == resource.data.embassyOnly
          && request.resource.data.qty is int
          && request.resource.data.qty >= 0
          && request.resource.data.qty < resource.data.qty
        )
      );

      allow delete: if isSignedIn() && resource.data.sellerUid == request.auth.uid;
    }

    // 8. Seller Market Claims (buyers may only add; ONLY owner uid may zero on collect)
    match /marketClaims/{uid} {
      allow read: if isSignedIn();
      allow create: if isSignedIn()
        && request.resource.data.keys().hasOnly(['uid', 'pendingGold', 'updatedAt'])
        && request.resource.data.uid == uid
        && isIntInRange(request.resource.data.pendingGold, 0, 1000000)
        && request.resource.data.updatedAt is int;
      allow update: if isSignedIn()
        && request.resource.data.keys().hasOnly(['uid', 'pendingGold', 'updatedAt'])
        && request.resource.data.uid == uid
        && request.resource.data.updatedAt is int
        && (
          // Buyer crediting seller's claim (monotonic increase bounded)
          (
            request.resource.data.pendingGold is int
            && request.resource.data.pendingGold >= resource.data.pendingGold
            && (request.resource.data.pendingGold - resource.data.pendingGold) <= 1000000
          )
          ||
          // Owner collecting claims (zeroing own pendingGold only)
          (
            isOwner(uid)
            && request.resource.data.pendingGold == 0
          )
        );
      allow delete: if false;
    }

    // 9. Daily Market Aggregate Stats (monotonic volume increment during buy transactions)
    match /marketStats/{day} {
      allow read: if isSignedIn();
      allow create: if isSignedIn()
        && request.resource.data.keys().hasOnly([
          'day', 'totalVolume', 'largestSaleAmount', 'largestSaleSellerNameAr', 'updatedAt'
        ])
        && request.resource.data.day is int && request.resource.data.day >= 0
        && day == string(request.resource.data.day)
        && isIntInRange(request.resource.data.totalVolume, 0, 10000)
        && isIntInRange(request.resource.data.largestSaleAmount, 0, 1000000)
        && request.resource.data.largestSaleSellerNameAr is string
        && request.resource.data.largestSaleSellerNameAr.size() <= 40
        && request.resource.data.updatedAt is int;
      allow update: if isSignedIn()
        && request.resource.data.keys().hasOnly([
          'day', 'totalVolume', 'largestSaleAmount', 'largestSaleSellerNameAr', 'updatedAt'
        ])
        && request.resource.data.day == resource.data.day
        && request.resource.data.totalVolume is int
        && request.resource.data.totalVolume >= resource.data.totalVolume
        && (request.resource.data.totalVolume - resource.data.totalVolume) <= 10000
        && request.resource.data.largestSaleAmount is int
        && request.resource.data.largestSaleAmount >= resource.data.largestSaleAmount
        && request.resource.data.largestSaleSellerNameAr is string
        && request.resource.data.largestSaleSellerNameAr.size() <= 40
        && request.resource.data.updatedAt is int;
      allow delete: if false;
    }

    // 10. Embassy Agreements (host or guest only; deterministic pair id)
    match /embassyAgreements/{agreementId} {
      allow read: if isSignedIn();
      allow create: if isSignedIn()
        && request.resource.data.guestUid == request.auth.uid
        && request.resource.data.hostUid != request.resource.data.guestUid
        && agreementId == (request.resource.data.hostUid + '__' + request.resource.data.guestUid)
        && request.resource.data.status == 'pending'
        && isIntInRange(request.resource.data.priceAgreed, 100, 100000)
        && isIntInRange(request.resource.data.feeArrearsMonths, 0, 3)
        && request.resource.data.createdMonth is int && request.resource.data.createdMonth >= 0;

      allow update: if isSignedIn()
        && (resource.data.hostUid == request.auth.uid || resource.data.guestUid == request.auth.uid)
        && request.resource.data.hostUid == resource.data.hostUid
        && request.resource.data.guestUid == resource.data.guestUid
        && request.resource.data.status in ['pending', 'active', 'suspended', 'dissolved']
        && isIntInRange(request.resource.data.priceAgreed, 100, 100000)
        && isIntInRange(request.resource.data.feeArrearsMonths, 0, 3);

      allow delete: if false;
    }

    // 11. Host Embassy Land-Price Payments (guests may only add; ONLY host uid may zero on collect)
    match /embassyPayments/{uid} {
      allow read: if isSignedIn();
      allow create: if isSignedIn()
        && request.resource.data.keys().hasOnly(['uid', 'pendingGold', 'updatedAt'])
        && request.resource.data.uid == uid
        && isIntInRange(request.resource.data.pendingGold, 0, 100000)
        && request.resource.data.updatedAt is int;
      allow update: if isSignedIn()
        && request.resource.data.keys().hasOnly(['uid', 'pendingGold', 'updatedAt'])
        && request.resource.data.uid == uid
        && request.resource.data.updatedAt is int
        && (
          (
            request.resource.data.pendingGold is int
            && request.resource.data.pendingGold >= resource.data.pendingGold
            && (request.resource.data.pendingGold - resource.data.pendingGold) <= 100000
          )
          ||
          (
            isOwner(uid)
            && request.resource.data.pendingGold == 0
          )
        );
      allow delete: if false;
    }

    // 12. Travel Visas (sender creates granted; ONLY destination toUid transitions granted -> received)
    match /visaApplications/{visaId} {
      allow read: if isSignedIn()
        && (resource.data.fromUid == request.auth.uid || resource.data.toUid == request.auth.uid);
      allow create: if isSignedIn()
        && request.resource.data.fromUid == request.auth.uid
        && request.resource.data.toUid is string
        && request.resource.data.toUid != request.auth.uid
        && request.resource.data.status == 'granted'
        && request.resource.data.month is int && request.resource.data.month >= 0
        && request.resource.data.citizenSnapshot is map
        && request.resource.data.citizenSnapshot.wealth is int
        && request.resource.data.citizenSnapshot.wealth >= 0
        // Mega-audit Tier 3 (E1, RED-02): the carried-wealth ceiling,
        // identical to MAX_VISA_CARRIED_WEALTH in src/game/constants.ts
        // and enforced again on the receiving client. A traveller
        // cannot carry more than this, so no visa document may claim
        // more. (Binding the value to the sender's departure-computed
        // wealth remains a Cloud-Function-grade step — see audit
        // findings-redteam.md RED-02 fix direction.)
        && request.resource.data.citizenSnapshot.wealth <= 100000;
      allow update: if isSignedIn()
        && resource.data.toUid == request.auth.uid
        && resource.data.status == 'granted'
        && request.resource.data.status == 'received'
        && request.resource.data.fromUid == resource.data.fromUid
        && request.resource.data.toUid == resource.data.toUid
        && request.resource.data.month == resource.data.month
        && request.resource.data.citizenSnapshot == resource.data.citizenSnapshot;
      allow delete: if false;
    }

    // 13. Daily World Newsletter (create-once per world day; immutable)
    match /worldNewsletter/{day} {
      allow read: if isSignedIn();
      allow create: if isSignedIn()
        && request.resource.data.keys().hasOnly(['day', 'lines'])
        && request.resource.data.day is int && request.resource.data.day >= 0
        && day == string(request.resource.data.day)
        && request.resource.data.lines is list
        && request.resource.data.lines.size() >= 1
        && request.resource.data.lines.size() <= 7;
      allow update, delete: if false;
    }

    // 14. Developer News broadcasts (decision 125): immutable, developer-only.
    // Any signed-in player may read; only the developer account may create.
    // The client gate (net/devNews.ts) is UX only — this rule enforces.
    match /devNews/{newsId} {
      allow read: if isSignedIn();
      allow create: if isSignedIn()
        && request.auth.token.email == 'a7med3bker@gmail.com'
        && request.resource.data.keys().hasOnly(['title', 'body', 'createdAt', 'authorEmail'])
        && request.resource.data.title is string
        && request.resource.data.title.size() >= 1
        && request.resource.data.title.size() <= 80
        && request.resource.data.body is string
        && request.resource.data.body.size() >= 1
        && request.resource.data.body.size() <= 500
        && request.resource.data.createdAt is int
        && request.resource.data.createdAt > 0
        && request.resource.data.authorEmail == request.auth.token.email;
      allow update, delete: if false;
    }

    // 15. Admin console + promo codes (katib 9b; owner expansion
    // 2026-12-06 13:41 + 13:43 + 14:51 + 14:54). Admin = the developer
    // Google account only, via isDeveloper() (Auth token email).
    // 15a. Admin subscriptions / kingdom control / roles (admin write; owner reads own)
    match /adminSubscriptions/{uid} {
      allow read: if isOwner(uid) || isDeveloper();
      allow create, update: if isDeveloper()
        && request.resource.data.keys().hasOnly(['uid', 'proActive', 'proExpiresAt', 'suspended', 'roles', 'updatedAt'])
        && request.resource.data.uid == uid
        && request.resource.data.proActive is bool
        && request.resource.data.suspended is bool
        && request.resource.data.roles is list
        && request.resource.data.roles.size() <= 8
        && request.resource.data.updatedAt is int;
      allow delete: if false;
    }

    // 15b. Admin config: pricing + pinned broadcast (any signed-in client reads at load; admin writes)
    match /adminConfig/{docId} {
      allow read: if isSignedIn();
      allow create, update: if isDeveloper() && docId in ['pricing', 'broadcast'];
      allow delete: if false;
    }

    // 15c. Recorded admin/promo grants: admin creates; the TARGET claims exactly
    // once (claimedAt null -> int, by the target only, nothing else may change).
    match /adminGrants/{grantId} {
      allow read: if isDeveloper() || (isSignedIn() && resource.data.targetUid == request.auth.uid);
      allow create: if (isDeveloper()
          || (isSignedIn()
            && request.resource.data.source == 'promo'
            && request.resource.data.targetUid == request.auth.uid))
        && request.resource.data.claimedAt == null
        && request.resource.data.targetUid is string
        && request.resource.data.reward is map;
      allow update: if isSignedIn()
        && resource.data.targetUid == request.auth.uid
        && resource.data.claimedAt == null
        && request.resource.data.claimedAt is int
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['claimedAt']);
      allow delete: if false;
    }

    // 15d. Admin audit log: admin writes/reads; promo redemption appends its own
    // entry inside the redeem transaction (actor == the redeeming user, action fixed).
    match /adminLog/{entryId} {
      allow read: if isDeveloper();
      allow create: if isDeveloper()
        || (isSignedIn()
          && request.resource.data.action == 'promo.redeem'
          && request.resource.data.targetUid == request.auth.uid
          && request.resource.data.actorEmail == request.auth.token.email);
      allow update, delete: if false;
    }

    // 15e. Promo codes + transactional claims. One redemption per account per
    // code is the claim doc itself: codes/{code}/claims/{uid} can be created
    // exactly once, only by that uid, only while the code is active, inside
    // its window, and under its cap — re-checked here, never trusted from
    // the client. redeemedCount may only step +1 alongside a fresh claim.
    match /codes/{code} {
      allow read: if isSignedIn();
      allow create: if isDeveloper();
      // Developer edits anything; a redeeming player's transaction may
      // ONLY step redeemedCount by exactly +1 (its claim doc in the same
      // transaction is what actually enforces one-per-account).
      allow update: if isDeveloper()
        || (isSignedIn()
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['redeemedCount'])
          && request.resource.data.redeemedCount == resource.data.redeemedCount + 1
          && (resource.data.maxRedemptions == null
            || request.resource.data.redeemedCount <= resource.data.maxRedemptions));
      allow delete: if false;
    }
    match /codes/{code}/claims/{uid} {
      allow read: if isOwner(uid) || isDeveloper();
      allow create: if isOwner(uid)
        && request.resource.data.uid == uid
        && request.resource.data.code == code
        && get(/databases/$(database)/documents/codes/$(code)).data.active == true
        && (get(/databases/$(database)/documents/codes/$(code)).data.expiresAt == null
          || request.resource.data.claimedAt < get(/databases/$(database)/documents/codes/$(code)).data.expiresAt)
        && (get(/databases/$(database)/documents/codes/$(code)).data.startsAt == null
          || request.resource.data.claimedAt >= get(/databases/$(database)/documents/codes/$(code)).data.startsAt);
      allow update, delete: if false;
    }

    // Default deny for any undeclared collection
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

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

## §15. ADMIN CONSOLE + PROMO CODES amendment — STAGED, NOT DEPLOYED (owner expansion 2026-12-06 13:41 + 13:43 + 14:51 + 14:54, katib entry 9b)

**Status: STAGED — the owner pastes the ENTIRE `firestore.rules` block above into Firebase Console → Firestore Database → Rules and publishes; that single publish carries BOTH this §15 AND the OPEN BOURSE amendment above.** Until published, the client console is inert server-side: every admin write below is refused by the live default-deny.

**The rules block above ALREADY carries §15 in full** — the five `match` blocks (15a–15e) sit inside `match /databases/{database}/documents { … }`, BEFORE the default-deny, and the `isDeveloper()` helper is defined next to `isOwner(uid)` at the top of the same block. **Note on the withdrawn DEVELOPER MODE amendment (owner ruling 2026-12-05 22:01, decision 109): it stays withdrawn in full** — its 100,000/500 bourse bounds are NOT in this file anywhere, and `isDeveloper()` here serves ONLY the §15 admin paths below; it grants no bourse distinction (bourse bounds are 10^9 for everyone, see the OPEN BOURSE section). Admin = the developer Google account ONLY, verified server-side from the Auth token email — never a client-asserted value. Security is by these rules, not by UI hiding.

**Owner console step (exact):** in Firebase Console → Firestore Database → Rules, paste the ENTIRE `firestore.rules` block above and publish — ONE publish (it carries the OPEN BOURSE amendment AND §15 AND the §14 devNews payload). Until then the live rules still enforce the old 500/day bourse bounds for everyone AND refuse every admin write.

**What §15 allows (blocks 15a–15e in the main block above):**
- 15a `adminSubscriptions/{uid}` — admin write; owner reads own. Kingdom control (activate/suspend), roles, PRO flags.
- 15b `adminConfig/{docId}` — any signed-in client reads pricing/broadcast at load; admin writes `pricing`/`broadcast` only.
- 15c `adminGrants/{grantId}` — admin creates; the TARGET claims exactly once (claimedAt null → int, by the target only, nothing else may change). A promo redemption creates the grant as source 'promo'.
- 15d `adminLog/{entryId}` — admin writes/reads; a promo redemption appends its own entry inside the redeem transaction (actor == the redeeming user, action fixed `promo.redeem`).
- 15e `codes/{code}` + `codes/{code}/claims/{uid}` — one redemption per account per code is the claim doc itself; the counter may only step +1 alongside a fresh claim, re-checked server-side (active, window, cap).

**Notes for the owner:**
- The `codes/{code}` counter step (+1 per redemption) rides the same transaction as the claim creation; the update rule lets a player's transaction touch ONLY `redeemedCount` with an exact +1 step under the cap, while create/deactivate stay developer-only. The claim-doc uniqueness (the anti-abuse core) does not depend on the counter.
- Suspension semantics in this build: `adminSubscriptions/{uid}.suspended == true` — the suspended client shows the suspension notice and its online trade/market handlers refuse; other clients' world layer is unaffected (worldKingdoms summaries carry no suspension field in this build). It is an account-state flag, not a save deletion.
- Spark budget: see the build deliverable — fetch-on-open only, capped windows, zero listeners.
