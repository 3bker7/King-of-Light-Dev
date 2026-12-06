/**
 * Developer News — Firestore I/O (owner ruling 2026-12-05 22:44, decision 125).
 *
 * QUOTA DISCIPLINE (the Ping lesson, hard): this module performs exactly
 * TWO kinds of Firestore call, both one-shot:
 *  - list(): ONE getDocs query per panel open (orderBy createdAt desc,
 *    limit DEV_NEWS_LIMIT). No listener, no polling, no background fetch.
 *  - publish(): ONE addDoc per broadcast, developer-gated.
 * There is deliberately NO onSnapshot anywhere in this feature — the
 * DevNewsStore interface below exposes only list() + publish(), so a
 * listener is structurally impossible for any caller to add by accident.
 *
 * Firestore rules (FIRESTORE_RULES.md §14, must be pasted in the console
 * before online publish works): any signed-in user may READ devNews;
 * only the developer account (request.auth.token.email ==
 * 'a7med3bker@gmail.com') may CREATE, with title 1..80, body 1..500,
 * createdAt int > 0, authorEmail == the token email; no update/delete.
 * The client-side gate in publishDevNews() is UX only — the rule enforces.
 */
import { DEV_NEWS_LIMIT, sanitizeDevNewsItem, sortDevNewsItems } from '../game/devNews';
import type { DevNewsItem } from '../game/devNews';
import { isDeveloperAccount } from '../game/developer';
import { DEV_NEWS_BODY_MAX, DEV_NEWS_TITLE_MAX } from '../game/devNews';
import { getFirebaseServices } from './firebase';

/**
 * The ONLY store surface this feature ever touches. No subscribe method
 * exists on purpose — see the header note.
 */
export interface DevNewsStore {
  list(limit: number): Promise<{ items: DevNewsItem[]; docsRead: number }>;
  publish(item: Omit<DevNewsItem, 'id'>): Promise<string>;
}

function cleanPublishText(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Firestore-backed store. Returns null in local mode (firebaseConfig =
 * null): the panel then shows its honest offline note and performs zero
 * network calls. The firebase/firestore module is imported dynamically,
 * so local mode never loads it (same pattern as worldNewsletter.ts).
 */
export async function getDevNewsStore(): Promise<DevNewsStore | null> {
  const services = await getFirebaseServices();
  if (!services) return null;
  const { addDoc, collection, getDocs, limit, orderBy, query } =
    await import('firebase/firestore');
  return {
    async list(lim: number) {
      const q = query(
        collection(services.db, 'devNews'),
        orderBy('createdAt', 'desc'),
        limit(lim)
      );
      const snap = await getDocs(q);
      const items: DevNewsItem[] = [];
      for (const docSnap of snap.docs) {
        const clean = sanitizeDevNewsItem({
          id: docSnap.id,
          ...(docSnap.data() as Record<string, unknown>),
        });
        if (clean) items.push(clean);
      }
      // docsRead is the billed count: the query's returned documents.
      return { items: sortDevNewsItems(items), docsRead: snap.docs.length };
    },
    async publish(item: Omit<DevNewsItem, 'id'>) {
      const ref = await addDoc(collection(services.db, 'devNews'), {
        title: item.title,
        body: item.body,
        createdAt: item.createdAt,
        authorEmail: item.authorEmail ?? null,
      });
      return ref.id;
    },
  };
}

/**
 * One panel open = one store.list() call, capped at DEV_NEWS_LIMIT.
 * A null store (local mode) returns an empty list with zero reads.
 */
export async function fetchDevNewsItems(
  store: DevNewsStore | null
): Promise<{ items: DevNewsItem[]; docsRead: number }> {
  if (!store) return { items: [], docsRead: 0 };
  const { items, docsRead } = await store.list(DEV_NEWS_LIMIT);
  const clean: DevNewsItem[] = [];
  for (const item of items) {
    const sane = sanitizeDevNewsItem(item);
    if (sane) clean.push(sane);
  }
  return { items: sortDevNewsItems(clean).slice(0, DEV_NEWS_LIMIT), docsRead };
}

export type PublishDevNewsResult =
  | { ok: true; id: string }
  | {
      ok: false;
      reason: 'not-developer' | 'invalid' | 'offline';
    };

/**
 * Publishes one broadcast. The developer gate runs FIRST, before the store
 * is touched: a non-developer account (or a guest) can never cause a
 * write, and the publish path does not exist for them in the UI either
 * (DevNewsPanel renders the form only when isDeveloper).
 */
export async function publishDevNews(
  store: DevNewsStore | null,
  input: { email: string | null | undefined; title: string; body: string }
): Promise<PublishDevNewsResult> {
  if (!isDeveloperAccount(input.email)) {
    return { ok: false, reason: 'not-developer' };
  }
  const title = cleanPublishText(input.title);
  const body = cleanPublishText(input.body);
  // Over-long input is refused, never silently truncated: the developer's
  // words go out exactly as written (the panel caps input at the same
  // lengths, so this only bites programmatic calls).
  if (
    title.length === 0 ||
    title.length > DEV_NEWS_TITLE_MAX ||
    body.length === 0 ||
    body.length > DEV_NEWS_BODY_MAX
  ) {
    return { ok: false, reason: 'invalid' };
  }
  if (!store) return { ok: false, reason: 'offline' };
  const id = await store.publish({
    title,
    body,
    createdAt: Date.now(),
    authorEmail: input.email!.trim().toLowerCase(),
  });
  return { ok: true, id };
}
