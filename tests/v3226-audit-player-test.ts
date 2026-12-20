// AUD-09/11/18/19/20/21 player/quality slice regression gate.
import { readFileSync } from 'node:fs';
import { adviceAvailability } from '../src/components/adviceAvailability';
import {
  LOCAL_ANALYTICS_KEY,
  readLocalAnalytics,
  recordLocalEvent,
  sanitizeLocalAnalytics,
} from '../src/components/localAnalytics';
import {
  WORLD_MAP_FETCH_LIMIT,
  worldMapFetchLimit,
} from '../src/net/worldMap';

let pass = 0;
let fail = 0;
const ok = (c: boolean, name: string) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${name}`);
};
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// AUD-11: locked advice never routes; available advice does.
const locked = adviceAvailability({ type: 'arm_theme', themeId: 'orchard' }, 1);
ok(!locked.available && locked.unlockLevel === 2, 'level-2 building locked at level 1');
ok(!!locked.lockedReasonAr?.includes('المستوى 2'), 'locked reason names opening level simply');
ok(adviceAvailability({ type: 'arm_theme', themeId: 'orchard' }, 2).available, 'same building available at level 2');
ok(adviceAvailability({ type: 'arm_theme', themeId: 'bakery' }, 1).available, 'food building available at level 1');
ok(!adviceAvailability({ type: 'open_bourse' }, 1).available, 'bourse advice locked at level 1');
ok(adviceAvailability({ type: 'open_bourse' }, 1, true).available, 'developer bypass preserved');
const app = read('src/App.tsx');
ok(app.includes('adviceAvailability(') && app.includes('setAdviceNoticeAr(availability.lockedReasonAr)'), 'one remedy router guards every advice route');
ok(read('src/components/RemedyText.tsx').includes('الفتح في المستوى'), 'locked remedy is plain words, not a link');

// AUD-09/21: Escape covers panels that lacked it; backdrops close;
// dialog labels + visible focus + no tap delay.
for (const token of ['setHudDetail(null)', 'setAwayReport(null)', 'setStockOpen(false)', 'setAdminConsoleOpen(false)']) {
  ok(app.includes(token), `Escape closes via ${token}`);
}
for (const f of ['AwayReport.tsx', 'BankOverlay.tsx']) {
  const src = read(`src/components/${f}`);
  ok(src.includes('onClick={onClose}') && src.includes('role="dialog"') && src.includes('aria-modal="true"'), `${f} backdrop-close + dialog label`);
}
ok(read('src/components/HudDetailsPanel.tsx').includes('role="dialog"'), 'HUD panel labelled dialog');
const css = read('src/index.css');
ok(css.includes(':focus-visible') && css.includes('touch-action: manipulation'), 'visible focus + first-tap no zoom delay');
ok(css.includes('prefers-reduced-motion'), 'reduced motion respected');

// AUD-18: hard map read ceiling + composite indexes for market/map.
ok(WORLD_MAP_FETCH_LIMIT === 400 && worldMapFetchLimit(200) === 400, 'map fetch capped at 400 docs');
ok(worldMapFetchLimit(10) === 20 && worldMapFetchLimit(9999) === 400, 'map fetch scales down and never exceeds cap');
const indexes = JSON.parse(read('firestore.indexes.json')) as {
  indexes: { collectionGroup: string; fields: { fieldPath: string }[] }[];
};
const hasIndex = (group: string, fields: string[]) =>
  indexes.indexes.some(
    (i) => i.collectionGroup === group && fields.every((f, n) => i.fields[n]?.fieldPath === f)
  );
ok(hasIndex('marketListings', ['resource', 'unitPriceSilver', '__name__']), 'market resource+price+id cursor index');
ok(hasIndex('marketListings', ['sellerUid', 'createdDay']), 'market seller index');
ok(hasIndex('marketReceipts', ['actorUid', 'createdAtMs']), 'receipts owner index');
ok(hasIndex('worldKingdoms', ['wx', 'wy']), 'world map position index');

// AUD-19: local counts only; foreign/personal fields dropped; no send.
const store = new Map<string, string>();
const storage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
};
recordLocalEvent(storage, 'session_start', Date.UTC(2026, 11, 14));
recordLocalEvent(storage, 'first_food_seen', Date.UTC(2026, 11, 14), true);
recordLocalEvent(storage, 'first_food_seen', Date.UTC(2026, 11, 15), true);
const rec = readLocalAnalytics(storage);
ok(rec.counts.session_start === 1 && rec.counts.first_food_seen === 1, 'milestone counted once');
ok(rec.firstDay.first_food_seen === '2026-12-14', 'first day kept, no identity');
const dirty = sanitizeLocalAnalytics({
  counts: { session_start: 3, uid: 9, email: 1 },
  firstDay: { session_start: '2026-12-14', name: 'x' },
  uid: 'secret',
});
ok(JSON.stringify(dirty).includes('secret') === false && !('uid' in dirty.counts), 'personal/foreign fields dropped');
const analyticsSrc = read('src/components/localAnalytics.ts');
ok(!/fetch\(|XMLHttpRequest|sendBeacon|https?:/.test(analyticsSrc), 'analytics never sends externally');
ok(store.has(LOCAL_ANALYTICS_KEY), 'analytics stored only on device');
ok(app.includes("recordLocalEvent(browserLocalAnalyticsStorage(), 'session_start')"), 'session funnel wired locally');

// AUD-20: heavy rare panels lazy, with instant Arabic loading answer.
for (const name of ['DesignsStoreOverlay', 'WorldMapOverlay', 'AdminConsolePanel']) {
  ok(app.includes(`const ${name} = lazy(`), `${name} lazy-loaded`);
}
ok(app.includes('لحظة… بنجهّز اللوحة'), 'first tap gets immediate loading feedback');

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
