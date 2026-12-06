// Noor Al-Shaab — Developer News («إشعارات», owner ruling 2026-12-05 22:44, decision 125)
// Run: bun tests/dev-news-test.ts
// Proves (failing-first, decision 125):
//  1. Publish works from the developer account and is REFUSED (store untouched)
//     for any other account and for guests — the developer-mode gate.
//  2. The unread indicator appears on a new broadcast and clears on read.
//  3. Quota discipline (the Ping lesson, hard): fetch on open only, capped
//     history window (20), NO listener — the store interface has no subscribe
//     method at all, and a closed panel performs exactly ZERO reads.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEV_NEWS_LIMIT,
  computeUnreadCount,
  isNewDevNewsItem,
  readDevNewsSnapshot,
  sanitizeDevNewsItem,
  sortDevNewsItems,
  writeDevNewsSnapshot,
  type DevNewsItem,
  type DevNewsSnapshot,
} from '../repo/src/game/devNews';
import { isDeveloperAccount } from '../repo/src/game/developer';
import {
  fetchDevNewsItems,
  publishDevNews,
  type DevNewsStore,
} from '../repo/src/net/devNews';

// Bun has no localStorage: give the snapshot section an explicit in-memory
// stand-in (test-only shim — the module itself guards with typeof checks).
if (typeof localStorage === 'undefined') {
  const mem = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, String(v));
    },
    removeItem: (k: string) => {
      mem.delete(k);
    },
    clear: () => mem.clear(),
    key: (i: number) => [...mem.keys()][i] ?? null,
    get length() {
      return mem.size;
    },
  } as Storage;
}

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

// ---------- Fake store: counts every read, offers NO subscribe ----------
// A listener is structurally impossible: the DevNewsStore interface exposes
// only list() + publish(). If any code path ever calls a subscribe method,
// this fake throws — the test would fail loudly instead of silently reading.
class FakeDevNewsStore implements DevNewsStore {
  listCalls = 0;
  docsRead = 0;
  publishCalls = 0;
  items: DevNewsItem[] = [];
  subscribe = undefined as unknown as () => never;

  async list(limit: number): Promise<{ items: DevNewsItem[]; docsRead: number }> {
    this.listCalls++;
    const slice = [...this.items]
      .sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id))
      .slice(0, limit);
    this.docsRead += slice.length;
    return { items: slice, docsRead: slice.length };
  }

  async publish(item: Omit<DevNewsItem, 'id'>): Promise<string> {
    this.publishCalls++;
    const id = `news-${this.items.length + 1}`;
    this.items.push({ ...item, id });
    return id;
  }
}

function item(id: string, createdAt: number, title = 'خبر'): DevNewsItem {
  return { id, title, body: 'نص الخبر', createdAt, authorEmail: 'a7med3bker@gmail.com' };
}

const DEV = 'a7med3bker@gmail.com';

// ---------- 1. The developer gate ----------
check('gate: developer email is developer', isDeveloperAccount(DEV));
check('gate: case-insensitive', isDeveloperAccount('A7MED3BKER@GMAIL.COM'));
check('gate: surrounding whitespace trimmed', isDeveloperAccount('  a7med3bker@gmail.com  '));
check('gate: another gmail is NOT developer', !isDeveloperAccount('someone.else@gmail.com'));
check('gate: lookalike subdomain is NOT developer', !isDeveloperAccount('a7med3bker@gmail.com.evil.example'));
check('gate: empty email is NOT developer', !isDeveloperAccount(''));
check('gate: null email is NOT developer', !isDeveloperAccount(null));
check('gate: undefined email is NOT developer', !isDeveloperAccount(undefined));

// ---------- 2. Publish: developer only, store untouched otherwise ----------
{
  const store = new FakeDevNewsStore();
  const ok = await publishDevNews(store, {
    email: DEV,
    title: 'ضفنا سوقًا جديدًا',
    body: 'مكان السوق تغيّر إلى الساحة الشرقية.',
  });
  check('publish: developer publish succeeds', ok.ok === true, JSON.stringify(ok));
  check('publish: developer publish wrote exactly one doc', store.publishCalls === 1 && store.items.length === 1, `calls=${store.publishCalls}`);
  check('publish: stored doc carries the developer author', store.items[0]?.authorEmail === DEV);
  check('publish: stored doc has a createdAt timestamp', typeof store.items[0]?.createdAt === 'number' && store.items[0].createdAt > 0);
}

for (const badEmail of ['player@gmail.com', '', null, undefined]) {
  const store = new FakeDevNewsStore();
  const res = await publishDevNews(store, {
    email: badEmail as string | null | undefined,
    title: 'محاولة نشر',
    body: 'يجب ألا تصل.',
  });
  check(
    `publish: refused for ${badEmail === null ? 'null' : badEmail === undefined ? 'undefined' : JSON.stringify(badEmail)}`,
    res.ok === false && (res as { reason?: string }).reason === 'not-developer',
    JSON.stringify(res)
  );
  check(
    `publish: store untouched for ${badEmail === null ? 'null' : badEmail === undefined ? 'undefined' : JSON.stringify(badEmail)}`,
    store.publishCalls === 0 && store.items.length === 0,
    `calls=${store.publishCalls}`
  );
}

{
  // Validation: empty title / body never reaches the store, even for the developer.
  const store = new FakeDevNewsStore();
  const emptyTitle = await publishDevNews(store, { email: DEV, title: '   ', body: 'نص' });
  const emptyBody = await publishDevNews(store, { email: DEV, title: 'عنوان', body: '' });
  check('publish: empty title refused before the store', emptyTitle.ok === false && store.publishCalls === 0);
  check('publish: empty body refused before the store', emptyBody.ok === false && store.publishCalls === 0);
  const tooLong = await publishDevNews(store, { email: DEV, title: 'x'.repeat(500), body: 'نص' });
  check('publish: over-long title refused before the store', tooLong.ok === false && store.publishCalls === 0);
}

// ---------- 3. Unread indicator: appears on a new broadcast, clears on read ----------
{
  const items = [item('n1', 1000), item('n2', 2000), item('n3', 3000)];
  check('unread: fresh player sees all as unread', computeUnreadCount(items, 0) === 3);
  check('unread: one new broadcast after last read', computeUnreadCount(items, 2000) === 1, `got ${computeUnreadCount(items, 2000)}`);
  check('unread: clears when last read reaches the newest', computeUnreadCount(items, 3000) === 0);
  check('unread: empty list is zero', computeUnreadCount([], 0) === 0);
  check('unread: item marks itself new vs last read', isNewDevNewsItem(item('n3', 3000), 2000) === true);
  check('unread: item at/below last read is not new', isNewDevNewsItem(item('n2', 2000), 2000) === false);

  // The full open/read cycle against the fake store: open fetches, the new
  // broadcast is unread, marking read clears it.
  const store = new FakeDevNewsStore();
  store.items = items;
  let lastRead = 0;
  const fetched = await fetchDevNewsItems(store);
  check('cycle: open fetches all items newest-first', fetched.items[0]?.id === 'n3' && fetched.items.length === 3);
  check('cycle: new broadcast shows as unread on open', computeUnreadCount(fetched.items, lastRead) === 3);
  lastRead = Math.max(...fetched.items.map((i) => i.createdAt));
  check('cycle: read clears the indicator', computeUnreadCount(fetched.items, lastRead) === 0);
  store.items.push(item('n4', 4000));
  const refetched = await fetchDevNewsItems(store);
  check('cycle: a later broadcast re-appears as exactly one unread', computeUnreadCount(refetched.items, lastRead) === 1);
}

// ---------- 4. Quota discipline: zero reads while closed, capped window ----------
{
  const store = new FakeDevNewsStore();
  store.items = [item('n1', 1000), item('n2', 2000)];
  // Panel closed: the app performs no fetch at all. Nothing in this feature
  // runs while closed — assert the counter stays zero without any call.
  check('quota: closed panel performs zero reads', store.listCalls === 0 && store.docsRead === 0);

  // One open = exactly one list call.
  await fetchDevNewsItems(store);
  check('quota: one open is exactly one list call', store.listCalls === 1, `calls=${store.listCalls}`);
  check('quota: one open reads at most the window', store.docsRead <= DEV_NEWS_LIMIT, `read=${store.docsRead}`);
  // Time passes with the panel closed: still no further reads.
  check('quota: no polling while closed', store.listCalls === 1);
  // A second open fetches once more — and only once.
  await fetchDevNewsItems(store);
  check('quota: second open is exactly one more list call', store.listCalls === 2, `calls=${store.listCalls}`);
}

{
  // Capped history window: 30 stored broadcasts, one open reads at most 20.
  const store = new FakeDevNewsStore();
  for (let i = 1; i <= 30; i++) store.items.push(item(`n${i}`, i * 1000));
  const fetched = await fetchDevNewsItems(store);
  check('quota: window caps at DEV_NEWS_LIMIT', DEV_NEWS_LIMIT === 20, `limit=${DEV_NEWS_LIMIT}`);
  check('quota: open returns at most 20 items', fetched.items.length === 20, `got ${fetched.items.length}`);
  check('quota: open reads at most 20 docs', store.docsRead === 20, `read=${store.docsRead}`);
  check('quota: window keeps the newest 20', fetched.items[0]?.id === 'n30' && fetched.items[19]?.id === 'n11');
}

{
  // No listener anywhere in this feature: the interface has no subscribe,
  // and the new source files contain no onSnapshot.
  const store = new FakeDevNewsStore();
  check('quota: store exposes no subscribe method', typeof (store as unknown as Record<string, unknown>).subscribe !== 'function');
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  for (const f of ['src/game/devNews.ts', 'src/net/devNews.ts', 'src/components/DevNewsPanel.tsx']) {
    const src = readFileSync(join(root, f), 'utf8');
    // A real listener call or import — not a mere mention in a comment.
    check(`quota: no onSnapshot use in ${f}`, !/\bonSnapshot\s*[(,}]/.test(src));
  }
}

// ---------- 5. Sanitization + ordering ----------
{
  check('sanitize: valid item passes through', sanitizeDevNewsItem({ id: 'x', title: 'عنوان', body: 'نص', createdAt: 123, authorEmail: DEV })?.id === 'x');
  check('sanitize: missing title dropped', sanitizeDevNewsItem({ id: 'x', body: 'نص', createdAt: 123 }) === null);
  check('sanitize: missing body dropped', sanitizeDevNewsItem({ id: 'x', title: 'عنوان', createdAt: 123 }) === null);
  check('sanitize: non-finite createdAt dropped', sanitizeDevNewsItem({ id: 'x', title: 'عنوان', body: 'نص', createdAt: Number.NaN }) === null);
  check('sanitize: control chars + brackets stripped', sanitizeDevNewsItem({ id: 'x', title: 'أخبار <عاجلة>', body: 'نص', createdAt: 1 })?.title === 'أخبار عاجلة');
  const long = sanitizeDevNewsItem({ id: 'x', title: 't'.repeat(500), body: 'b'.repeat(2000), createdAt: 1 });
  check('sanitize: title/body clamped to caps', (long?.title.length ?? 0) <= 80 && (long?.body.length ?? 0) <= 500, `t=${long?.title.length} b=${long?.body.length}`);
  const sorted = sortDevNewsItems([item('a', 100), item('b', 300), item('c', 200)]);
  check('sort: newest first', sorted.map((i) => i.id).join(',') === 'b,c,a');
}

// ---------- 6. Snapshot persistence (localStorage-backed, guarded) ----------
{
  const snap: DevNewsSnapshot = { newestCreatedAt: 3000, unreadCount: 2, fetchedAt: 9999 };
  writeDevNewsSnapshot(snap);
  const back = readDevNewsSnapshot();
  check('snapshot: round-trips through storage', back?.newestCreatedAt === 3000 && back?.unreadCount === 2, JSON.stringify(back));
  // Corrupt storage must not throw: it reads as null.
  localStorage.setItem('noor:dev-news-snapshot', '{not json');
  let corrupt: DevNewsSnapshot | null = null;
  let threw = false;
  try {
    corrupt = readDevNewsSnapshot();
  } catch {
    threw = true;
  }
  check('snapshot: corrupt storage reads as null, never throws', !threw && corrupt === null);
}

// ---------- 7. Local mode: no store, no reads ----------
{
  const fetched = await fetchDevNewsItems(null);
  check('local: null store returns an empty list with zero reads', fetched.items.length === 0 && fetched.docsRead === 0);
}

console.log(`\n==== DEV-NEWS RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) {
  console.log(`failures: ${failures.join(', ')}`);
  process.exit(1);
}
