// V3.250: market reads must page from a stable source order with
// startAfter cursors. A fixed first page must never hide the cheapest
// listing, one of my listings, or an unapplied recovery receipt.
import { readFileSync } from 'node:fs';
import {
  collectAllCursorPages,
  MARKET_LISTINGS_FETCH_LIMIT,
  MY_MARKET_FETCH_LIMIT,
  MY_RECEIPTS_FETCH_LIMIT,
} from '../src/net/worldMarket';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const ok = (cond: boolean, name: string) => {
  if (cond) {
    pass += 1;
    console.log('PASS', name);
  } else {
    fail += 1;
    console.log('FAIL', name);
  }
};

const market = readFileSync(new URL('../src/net/worldMarket.ts', import.meta.url), 'utf8');
const indexes = JSON.parse(
  readFileSync(new URL('../firestore.indexes.json', import.meta.url), 'utf8')
) as {
  indexes: Array<{
    collectionGroup: string;
    fields: Array<{ fieldPath: string; order: string }>;
  }>;
};

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);
ok(MARKET_LISTINGS_FETCH_LIMIT === 200, 'public listings page size remains 200');
ok(MY_MARKET_FETCH_LIMIT === 100, 'my listings page size remains 100');
ok(MY_RECEIPTS_FETCH_LIMIT === 1000, 'receipts page size remains 1000');

// Behavioural proof: 2,501 source-ordered rows are all recovered across
// 1,000-row pages, including the final row that a single fixed limit hid.
const source = Array.from({ length: 2501 }, (_, i) => i);
const cursors: Array<number | null> = [];
const recovered = await collectAllCursorPages(1000, async (cursor: number | null) => {
  cursors.push(cursor);
  const start = cursor === null ? 0 : cursor + 1;
  const items = source.slice(start, start + 1000);
  return {
    items,
    cursor: items.length ? items[items.length - 1] : null,
    docCount: items.length,
  };
});
ok(recovered.length === 2501, 'all receipt pages are followed to the end');
ok(recovered[2500] === 2500, 'the receipt beyond the old fixed limit is recovered');
ok(cursors.join(',') === ',999,1999', 'each next page starts after the previous cursor');

// An exactly-full final page requires one more empty read to prove the end.
const exact = await collectAllCursorPages(2, async (cursor: number | null) => {
  const start = cursor === null ? 0 : cursor + 1;
  const items = [0, 1].slice(start, start + 2);
  return { items, cursor: items.at(-1) ?? null, docCount: items.length };
});
ok(exact.join(',') === '0,1', 'exactly-full final page terminates cleanly');

// A broken/repeated cursor must fail closed instead of looping forever.
let repeatedCursorThrew = false;
try {
  await collectAllCursorPages(1, async () => ({ items: [1], cursor: 1, docCount: 1 }));
} catch {
  repeatedCursorThrew = true;
}
ok(repeatedCursorThrew, 'repeated cursor is rejected instead of looping forever');

ok(market.includes("orderBy('unitPriceSilver', 'asc')"), 'public listings order by price at source');
ok(market.includes("orderBy('createdDay', 'desc')"), 'my listings order newest at source');
ok(market.includes("orderBy('createdAtMs', 'asc')"), 'receipts order by time at source');
ok((market.match(/orderBy\(documentId\(\)/g) ?? []).length >= 3, 'all three reads have document-id tie-breaks');
ok((market.match(/startAfter\(cursor\)/g) ?? []).length >= 3, 'all three reads continue with startAfter');
ok(!market.includes("limit(MARKET_LISTINGS_FETCH_LIMIT))\n      : query(colRef, limit(MARKET_LISTINGS_FETCH_LIMIT))"), 'public listings are not a single fixed page');
ok(!market.includes("where('actorUid', '==', uid), limit(MY_RECEIPTS_FETCH_LIMIT)"), 'receipt recovery is not a single fixed page');
ok((market.match(/fetchMyMarketListingDocs\(/g) ?? []).length >= 3, 'my-listings cap and expiry paths reuse paged docs');

const hasIndex = (collectionGroup: string, fields: string[]) =>
  indexes.indexes.some(
    (idx) =>
      idx.collectionGroup === collectionGroup &&
      idx.fields.map((f) => `${f.fieldPath}:${f.order}`).join('|') === fields.join('|')
  );
ok(hasIndex('marketListings', ['resource:ASCENDING', 'unitPriceSilver:ASCENDING', '__name__:ASCENDING']), 'resource cheapest index declared');
ok(hasIndex('marketListings', ['unitPriceSilver:ASCENDING', '__name__:ASCENDING']), 'global cheapest index declared');
ok(hasIndex('marketListings', ['sellerUid:ASCENDING', 'createdDay:DESCENDING', '__name__:DESCENDING']), 'my listings index declared');
ok(hasIndex('marketReceipts', ['actorUid:ASCENDING', 'createdAtMs:ASCENDING', '__name__:ASCENDING']), 'receipt recovery index declared');

console.log(`v3249-market-cursor-pagination: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
