/**
 * Shared cursor pagination (extracted V3.441 from worldMarket so
 * embassy reads can page the same proven way).
 *
 * Follow every startAfter page until a short/empty page proves the
 * end. Page-size constants at call sites are page sizes, not total
 * read caps: a fixed first page could hide records beyond the limit,
 * and returning a silently truncated list is worse than paging.
 */
export interface CursorPage<T, C> {
  items: T[];
  cursor: C | null;
  docCount: number;
}

export async function collectAllCursorPages<T, C>(
  pageSize: number,
  fetchPage: (cursor: C | null) => Promise<CursorPage<T, C>>
): Promise<T[]> {
  if (!Number.isInteger(pageSize) || pageSize <= 0) {
    throw new Error('INVALID_PAGE_SIZE');
  }
  const out: T[] = [];
  let cursor: C | null = null;
  for (;;) {
    const page = await fetchPage(cursor);
    out.push(...page.items);
    if (page.docCount < pageSize) return out;
    if (page.cursor === null || page.cursor === cursor) {
      throw new Error('CURSOR_DID_NOT_ADVANCE');
    }
    cursor = page.cursor;
  }
}
