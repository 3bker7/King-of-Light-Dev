/**
 * Developer News («إشعارات», owner ruling 2026-12-05 22:44, decision 125).
 *
 * The developer broadcasts update news to ALL players («ضفنا كذا، مكان كذا،
 * عدلنا كذا») through one Firestore collection (`devNews`, one document per
 * broadcast). Players read it from the «إشعارات» entry in the header bar.
 *
 * PURE module (no Firebase import, no React): every rule here is unit-testable
 * without a network. Firestore I/O lives in `src/net/devNews.ts`; the panel
 * lives in `src/components/DevNewsPanel.tsx`.
 *
 * QUOTA DISCIPLINE (the Ping lesson, hard):
 * - Fetch on panel open ONLY, one query, capped window (DEV_NEWS_LIMIT).
 * - NO listener: nothing in this feature subscribes, polls, or reads while
 *   the panel is closed. The entry badge renders from the persisted snapshot
 *   below — it never triggers a fetch.
 * - Read budget (Firestore Spark: 50,000 reads/day, project-wide): one open
 *   costs at most DEV_NEWS_LIMIT document reads (20). See the build report
 *   for the full math.
 *
 * UNREAD SEMANTICS (why the badge can exist at all with zero background
 * reads): the badge counts items newer than the read watermark. The
 * watermark advances to the newest fetched item when the panel is OPENED —
 * i.e. opening the panel marks the previously fetched batch read, then a
 * fresh fetch discovers anything newer. A broadcast published after the
 * player's last open is therefore discovered at the NEXT open, shown as
 * «جديد» inside the panel, and counted in the badge until the following
 * open clears it. The price of zero background reads is that a player who
 * never opens the panel never learns of news — that trade-off is the ruling.
 */
export const DEV_NEWS_COLLECTION = 'devNews';

/** Capped history window: one open reads at most this many documents. */
export const DEV_NEWS_LIMIT = 20;

export const DEV_NEWS_TITLE_MAX = 80;
export const DEV_NEWS_BODY_MAX = 500;

/** Persisted snapshot: what the last open fetched (drives the entry badge). */
export const DEV_NEWS_SNAPSHOT_KEY = 'noor:dev-news-snapshot';

export interface DevNewsItem {
  id: string;
  title: string;
  body: string;
  /** Client milliseconds (Date.now()) at publish time; ordering key. */
  createdAt: number;
  authorEmail?: string;
}

export interface DevNewsSnapshot {
  /** createdAt of the newest item the last open fetched (the read watermark). */
  newestCreatedAt: number;
  /** Items newer than the watermark at fetch time (the entry badge count). */
  unreadCount: number;
  fetchedAt: number;
}

/**
 * Display-text cleaning, mirroring the shared rule in net/worldTypes
 * (trim, strip control characters + angle brackets, collapse spaces, cap
 * length). Kept local: game/ modules must not import from net/.
 */
function cleanDevNewsText(raw: unknown, maxLength: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Validates one raw Firestore document (or one fake-store row). Drops
 * anything malformed instead of rendering it — a broadcast with no title,
 * no body, or a non-finite timestamp never reaches the panel.
 */
export function sanitizeDevNewsItem(raw: unknown): DevNewsItem | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.id !== 'string' || row.id.trim().length === 0) return null;
  const title = cleanDevNewsText(row.title, DEV_NEWS_TITLE_MAX);
  const body = cleanDevNewsText(row.body, DEV_NEWS_BODY_MAX);
  if (title.length === 0 || body.length === 0) return null;
  if (typeof row.createdAt !== 'number' || !Number.isFinite(row.createdAt)) {
    return null;
  }
  const authorEmail =
    typeof row.authorEmail === 'string' ? row.authorEmail : undefined;
  return {
    id: row.id.trim(),
    title,
    body,
    createdAt: Math.floor(row.createdAt),
    authorEmail,
  };
}

/** Newest first; document id breaks createdAt ties deterministically. */
export function sortDevNewsItems(items: ReadonlyArray<DevNewsItem>): DevNewsItem[] {
  return [...items].sort((a, b) => {
    if (b.createdAt !== a.createdAt) return b.createdAt - a.createdAt;
    return b.id.localeCompare(a.id);
  });
}

/** Items newer than the read watermark. */
export function isNewDevNewsItem(
  item: DevNewsItem,
  lastReadCreatedAt: number
): boolean {
  return item.createdAt > lastReadCreatedAt;
}

/** The entry badge count: fetched items newer than the watermark. */
export function computeUnreadCount(
  items: ReadonlyArray<DevNewsItem>,
  lastReadCreatedAt: number
): number {
  let count = 0;
  for (const item of items) {
    if (isNewDevNewsItem(item, lastReadCreatedAt)) count++;
  }
  return count;
}

function readStorage(key: string): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  } catch {
    // Storage unavailable: the badge simply falls back to zero.
  }
}

export function readDevNewsSnapshot(): DevNewsSnapshot | null {
  const raw = readStorage(DEV_NEWS_SNAPSHOT_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<DevNewsSnapshot>;
    if (
      typeof parsed.newestCreatedAt !== 'number' ||
      !Number.isFinite(parsed.newestCreatedAt) ||
      typeof parsed.unreadCount !== 'number' ||
      !Number.isFinite(parsed.unreadCount) ||
      typeof parsed.fetchedAt !== 'number' ||
      !Number.isFinite(parsed.fetchedAt)
    ) {
      return null;
    }
    return {
      newestCreatedAt: Math.max(0, Math.floor(parsed.newestCreatedAt)),
      unreadCount: Math.max(0, Math.floor(parsed.unreadCount)),
      fetchedAt: Math.floor(parsed.fetchedAt),
    };
  } catch {
    return null;
  }
}

export function writeDevNewsSnapshot(snapshot: DevNewsSnapshot): void {
  writeStorage(DEV_NEWS_SNAPSHOT_KEY, JSON.stringify(snapshot));
}
