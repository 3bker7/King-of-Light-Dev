// V3.2724 — owner-keyed pre-identity-swap local save backup.
// Defect: adopting another account's cloud save (or granting a
// fresh kingdom) overwrote the single local slot with no copy of
// the kingdom being replaced. If that kingdom's cloud proof had
// failed, its only copy was silently destroyed. A single backup
// key would repeat the loss on the next swap back, so backups are
// keyed by the slot owner being replaced (or guest).
import { readFileSync } from 'node:fs';

let pass = 0;
let fail = 0;
const ok = (name: string, cond: boolean, detail = '') => {
  if (cond) pass++;
  else fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${cond ? '' : ` ${detail}`}`);
};

const store = new Map<string, string>();
let failSetFor: string | null = null;
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (k === failSetFor) throw new Error('QuotaExceededError');
    store.set(k, String(v));
  },
  removeItem: (k: string) => { store.delete(k); },
};
const infoLogs: any[] = [];
const realInfo = console.info;
console.info = (...args: any[]) => { infoLogs.push(args); };

const { SAVE_KEY } = await import('../src/game/constants');
const cloudSync = await import('../src/net/cloudSync') as any;
const backup = cloudSync.backupLocalSaveBeforeIdentitySwap;
const recordAfter = cloudSync.recordIdentitySwapAfter;
const keyFor = cloudSync.preIdentitySwapSaveKey;

ok('backup API exported',
  typeof backup === 'function' &&
  typeof recordAfter === 'function' &&
  typeof keyFor === 'function');
ok('backup keys owner-keyed',
  typeof keyFor === 'function' &&
  keyFor('uid-old-123456') === `${SAVE_KEY}:pre-identity-swap:uid-old-123456` &&
  keyFor(null) === `${SAVE_KEY}:pre-identity-swap:guest`,
  typeof keyFor === 'function' ? keyFor('uid-old-123456') : 'missing');

const oldSave = JSON.stringify({
  version: 3, totalMonths: 14, day: 61, population: 16, gold: 1897,
});
store.set(SAVE_KEY, oldSave);
const first = typeof backup === 'function'
  ? backup({
      reason: 'cross-user-cloud-adopt',
      slotOwnerUid: 'uid-old-123456',
      incomingUid: 'uid-new-123456',
      before: { totalMonths: 14, day: 61, population: 16 },
    })
  : null;
ok('cross-user backup succeeds', first?.ok === true, JSON.stringify(first));
ok('backup bytes exact + raw.length measure',
  typeof keyFor === 'function' &&
  store.get(keyFor('uid-old-123456')) === oldSave &&
  first?.bytes === oldSave.length);
ok('live save untouched by backup', store.get(SAVE_KEY) === oldSave);

const newSave = JSON.stringify({ version: 3, totalMonths: 9, day: 40, population: 12 });
store.set(SAVE_KEY, newSave);
if (first && typeof recordAfter === 'function') {
  recordAfter(first, { totalMonths: 9, day: 40, population: 12 });
}
const beforeLog = infoLogs.find((a) => a[1]?.phase === 'before')?.[1];
const afterLog = infoLogs.find((a) => a[1]?.phase === 'after')?.[1];
ok('before diagnostic fields truthful',
  beforeLog?.bytes === oldSave.length &&
  beforeLog?.totalMonths === 14 &&
  beforeLog?.day === 61 &&
  beforeLog?.population === 16 &&
  beforeLog?.slotOwner === 'uid-old-' &&
  beforeLog?.uid === 'uid-new-',
  JSON.stringify(beforeLog));
ok('after diagnostic fields truthful',
  afterLog?.bytes === newSave.length &&
  afterLog?.totalMonths === 9 &&
  afterLog?.day === 40 &&
  afterLog?.population === 12,
  JSON.stringify(afterLog));
ok('diagnostic carries no raw save or full uid',
  !JSON.stringify(infoLogs).includes(oldSave) &&
  !JSON.stringify(infoLogs).includes('uid-old-123456') &&
  !JSON.stringify(infoLogs).includes('uid-new-123456'));

// Swap back: B's backup must not clobber A's preserved kingdom.
const second = typeof backup === 'function'
  ? backup({
      reason: 'cross-user-fresh-grant',
      slotOwnerUid: 'uid-new-123456',
      incomingUid: 'uid-old-123456',
      before: { totalMonths: 9, day: 40, population: 12 },
    })
  : null;
ok('swap-back backup succeeds', second?.ok === true, JSON.stringify(second));
ok('owner backups coexist',
  typeof keyFor === 'function' &&
  store.get(keyFor('uid-old-123456')) === oldSave &&
  store.get(keyFor('uid-new-123456')) === newSave);

// Guest slot keyed separately.
const guestSave = JSON.stringify({ version: 3, totalMonths: 2, day: 9, population: 7 });
store.set(SAVE_KEY, guestSave);
const guest = typeof backup === 'function'
  ? backup({
      reason: 'cloud-newer-adopt',
      slotOwnerUid: null,
      incomingUid: 'uid-new-123456',
      before: { totalMonths: 2, day: 9, population: 7 },
    })
  : null;
ok('guest backup succeeds under guest key',
  guest?.ok === true &&
  typeof keyFor === 'function' &&
  store.get(keyFor(null)) === guestSave);

// Quota failure is explicit and preserves every prior backup.
store.set(SAVE_KEY, JSON.stringify({ version: 3, totalMonths: 20, day: 80, population: 20 }));
failSetFor = typeof keyFor === 'function' ? keyFor('uid-third-123') : null;
const failed = typeof backup === 'function'
  ? backup({
      reason: 'cross-user-cloud-adopt',
      slotOwnerUid: 'uid-third-123',
      incomingUid: 'uid-old-123456',
      before: { totalMonths: 20, day: 80, population: 20 },
    })
  : null;
failSetFor = null;
ok('quota backup failure explicit', failed?.ok === false, JSON.stringify(failed));
ok('failed backup keeps prior owner backups',
  typeof keyFor === 'function' &&
  store.get(keyFor('uid-old-123456')) === oldSave &&
  store.get(keyFor('uid-new-123456')) === newSave &&
  store.get(keyFor(null)) === guestSave);

// Empty slot: ok with zero bytes, older backups survive.
store.delete(SAVE_KEY);
const empty = typeof backup === 'function'
  ? backup({
      reason: 'cross-user-fresh-grant',
      slotOwnerUid: 'uid-empty-123',
      incomingUid: 'uid-new-123456',
      before: { totalMonths: 0, day: 1, population: 0 },
    })
  : null;
ok('empty slot ok zero bytes', empty?.ok === true && empty?.bytes === 0, JSON.stringify(empty));
ok('empty slot keeps older backups',
  typeof keyFor === 'function' && store.get(keyFor('uid-old-123456')) === oldSave);

console.info = realInfo;

// App wiring: flush + backup before dispatch at exactly the three
// identity-replacing writes; same-owner newer adoption excluded.
const app = readFileSync('src/App.tsx', 'utf8');
const bootstrap = app.slice(
  app.indexOf('const slotOwnerUid = readCloudSlotOwnerUid();'),
  app.indexOf('const proofUpload = await uploadCloudSave'),
);
ok('exactly three backup calls in bootstrap',
  (bootstrap.match(/backupLocalSaveBeforeIdentitySwap\(/g) ?? []).length === 3,
  String((bootstrap.match(/backupLocalSaveBeforeIdentitySwap\(/g) ?? []).length));
ok('flush precedes every backup',
  (bootstrap.match(/flushSaveNow\('identity-swap-preflush'\)/g) ?? []).length >= 3 &&
  bootstrap.indexOf("flushSaveNow('identity-swap-preflush')") <
    bootstrap.indexOf('backupLocalSaveBeforeIdentitySwap('));
ok('backup failure fails closed before dispatch',
  bootstrap.includes('if (!backup.ok)') &&
  bootstrap.includes('لم نغيّر مملكتك') &&
  bootstrap.indexOf('if (!backup.ok)') <
    bootstrap.indexOf("type: 'APPLY_CLOUD_SAVE'"));
ok('guest-only newer adoption backup',
  bootstrap.includes('if (!slotOwnerUid)') &&
  bootstrap.includes("reason: 'cloud-newer-adopt'"));
ok('replacement write checked at all three swaps',
  (bootstrap.match(/if \(!saveGameToStorage\(/g) ?? []).length === 3);
ok('local save failure face set on replacement failure',
  (bootstrap.match(/setLocalSaveFailed\(true\)/g) ?? []).length >= 3);
ok('marker still written in bootstrap before cloud proof',
  (bootstrap.match(/writeCloudSlotOwnerUid\(worldUser\.uid\);/g) ?? []).length === 2);
ok('version V3.2726',
  readFileSync('src/game/updateGuard.ts', 'utf8').includes("GAME_VERSION = 'V3.2726'"));

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32722 ok ${pass}/${pass}`);
if (fail) process.exit(1);
