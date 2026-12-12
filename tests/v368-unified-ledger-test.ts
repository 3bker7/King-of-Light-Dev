// V3.68 — unified project transaction ledger + profit/liquidity
// separation (ChatGPT economy summary, applied in order): every
// project money line — sales, purchases, wages, upkeep AND tax —
// lands in ONE book at the moment it moves, and the derived view
// keeps profit (the book's net) separate from liquidity (the owner's
// cash against his reserve). A profitable project can be illiquid;
// a liquid owner can run a losing project. The two never merge.
// Run: bun tests/v368-unified-ledger-test.ts
import { readFileSync } from 'node:fs';
import {
  emptyPrivateBooks,
  mergePrivateBooks,
  privateBooksNet,
  projectLedgerView,
} from '../src/game/privateBooks';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

check('empty book has a tax line', emptyPrivateBooks().tax === 0);
{
  const books = mergePrivateBooks(emptyPrivateBooks(),
    { sales: 100, purchases: 40, wages: 30, upkeep: 5, tax: 10 });
  check('net = sales - purchases - wages - upkeep - tax',
    privateBooksNet(books) === 15, String(privateBooksNet(books)));
  check('legacy book without tax still nets honestly',
    privateBooksNet({ sales: 50, purchases: 20, wages: 10, upkeep: 5 } as any) === 15);
}
{
  // Profitable but illiquid: net +15, owner cash below reserve.
  const v = projectLedgerView({
    books: { sales: 100, purchases: 40, wages: 30, upkeep: 5, tax: 10 },
    ownerWealth: 8, reserveGold: 20,
  });
  check('profit and liquidity are separate fields',
    v.netProfit === 15 && v.liquidity === 8 && v.liquidityGap === 12 && v.profitable && !v.liquid,
    JSON.stringify(v));
  // Liquid but losing: cash rich, book negative.
  const w = projectLedgerView({
    books: { sales: 20, purchases: 40, wages: 30, upkeep: 5, tax: 0 },
    ownerWealth: 500, reserveGold: 20,
  });
  check('liquid owner can run a losing project',
    w.netProfit === -55 && w.liquid && !w.profitable, JSON.stringify(w));
}
{
  const mp = readFileSync(new URL('../src/game/monthlyProcessor.ts', import.meta.url), 'utf8');
  check('business tax is recorded in the unified book at settlement',
    /addToPrivateBooks\([^)]*\{ tax:/.test(mp) || mp.includes('{ tax: pay }') || mp.includes('tax: pay'));
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
