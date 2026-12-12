// Chain Step 3 (element 2 M4/M5): the private business's profit books.
//
// One equation, audited: net = sales − purchases − wages − upkeep.
// Every line has a real cause — sales and purchases from purchase-order
// settlements (the chain tick), wages from the private payroll, upkeep
// from the owner's own wallet — and every line is recorded at the
// moment the money moves, never reconstructed afterwards. The books
// live on the cube (the business), not on the owner: a business that
// changes hands by inheritance keeps its books, so the heir reads the
// same truth the dead owner lived with.
import type { Cube, PrivateBooks } from './types';

export function emptyPrivateBooks(): PrivateBooks {
  return { sales: 0, purchases: 0, wages: 0, upkeep: 0, tax: 0 };
}

export function privateBooksNet(books: PrivateBooks | undefined): number {
  if (!books) return 0;
  return (
    books.sales - books.purchases - books.wages - books.upkeep - (books.tax ?? 0)
  );
}

/**
 * V3.68 — profit and liquidity, separated (ChatGPT summary). Profit
 * is the unified book's net; liquidity is the owner's cash against
 * his reserve. A profitable project can be illiquid (sales booked,
 * cash below reserve) and a liquid owner can run a losing project —
 * any decision reading one as the other misreads the business.
 */
export interface ProjectLedgerView {
  sales: number;
  purchases: number;
  wages: number;
  upkeep: number;
  tax: number;
  netProfit: number;
  profitable: boolean;
  liquidity: number;
  reserveGold: number;
  liquidityGap: number;
  liquid: boolean;
}

export function projectLedgerView(input: {
  books: PrivateBooks | undefined;
  ownerWealth: number;
  reserveGold: number;
}): ProjectLedgerView {
  const b = input.books ?? emptyPrivateBooks();
  const netProfit = privateBooksNet(b);
  const liquidity = Number.isFinite(input.ownerWealth)
    ? Math.max(0, Math.floor(input.ownerWealth)) : 0;
  const reserveGold = Number.isFinite(input.reserveGold)
    ? Math.max(0, Math.floor(input.reserveGold)) : 0;
  return {
    sales: b.sales, purchases: b.purchases, wages: b.wages,
    upkeep: b.upkeep, tax: b.tax ?? 0,
    netProfit, profitable: netProfit > 0,
    liquidity, reserveGold,
    liquidityGap: Math.max(0, reserveGold - liquidity),
    liquid: liquidity >= reserveGold,
  };
}

/** Pure merge: the running books plus a patch. */
export function mergePrivateBooks(
  current: PrivateBooks | undefined,
  patch: Partial<PrivateBooks>
): PrivateBooks {
  const base = current ?? emptyPrivateBooks();
  return {
    sales: base.sales + (patch.sales ?? 0),
    purchases: base.purchases + (patch.purchases ?? 0),
    wages: base.wages + (patch.wages ?? 0),
    upkeep: base.upkeep + (patch.upkeep ?? 0),
    tax: (base.tax ?? 0) + (patch.tax ?? 0),
  };
}

/** Immutable: return the cube with the patch added to its running books. */
export function addToPrivateBooks(
  cube: Cube,
  patch: Partial<PrivateBooks>
): Cube {
  return { ...cube, privateBooks: mergePrivateBooks(cube.privateBooks, patch) };
}

/** Immutable: snapshot the running month into last month and zero it. */
export function snapshotPrivateBooks(cube: Cube): Cube {
  return {
    ...cube,
    privateBooksLastMonth: cube.privateBooks ?? emptyPrivateBooks(),
    privateBooks: emptyPrivateBooks(),
  };
}
