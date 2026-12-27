// PREPARED GUARD — IMPORT_PERSISTENCE_BEFORE_SUCCESS (2026-12-25)
// Not yet in the repo and NOT run during verification (read-only task).
// On implementation: move to tests/v<version>-import-persistence-test.ts,
// update GUARD_FILE below, add it to CURATED in scripts/run-tests.mjs.
// Expected to FAIL before the fix: persistImportedSave does not exist yet
// and handleImportSave announces success with no SAVE_KEY write.
//
// Gates (spec: import-persistence-slice-spec-2026-12-25.md §3):
// 1 SAVE_KEY holds the prepared imported payload, read-back exact,
//   BEFORE dispatch/success. 2 write throw => refusal, old save intact.
// 3 silent drop (setItem stores nothing) => refusal via read-back,
//   last-saved marker not advanced. 4 marker only after match.
// 5 golden pin stays before the write. 6 dispatched payload === persisted.
// 7 60-tick sim on the hydrated persisted payload stays sound.
import { readFileSync } from 'node:fs';
import { buildSaveTransfer, parseSaveTransfer } from '../src/game/saveTransfer';
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { persistImportedSave, serializeGameState } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { SAVE_KEY } from '../src/game/constants';
import { LAST_SAVED_AT_KEY } from '../src/game/saveIndicator';
import { GAME_VERSION } from '../src/game/updateGuard';

let fail = 0;
const ok = (c: boolean, n: string, x?: unknown) => {
  if (c) console.log('PASS -', n);
  else { fail++; console.log('FAIL -', n, x); }
};
ok(/^V3\.\d+$/.test(GAME_VERSION), 'version', GAME_VERSION);

const GUARD_FILE = 'tests/v32742-import-persistence-test.ts'; // set on implementation
ok(
  readFileSync('scripts/run-tests.mjs', 'utf8').includes(`'${GUARD_FILE}'`),
  'guard in curated list'
);

// --- localStorage stub with failure modes ---
type Mode = 'ok' | 'throw' | 'silent-drop';
let mode: Mode = 'ok';
const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => {
    if (mode === 'throw') throw new Error('QuotaExceededError');
    if (mode === 'silent-drop') return; // stores nothing, no throw
    store.set(k, String(v));
  },
  removeItem: (k: string) => { store.delete(k); },
};

const T = Date.UTC(2026, 11, 25, 12);
// Current kingdom already on disk under SAVE_KEY.
const current: any = createFreshGameState(T - 86_400_000, 7, createSeededRng(7));
const oldRaw = JSON.stringify(serializeGameState(current, T - 86_400_000));
store.set(SAVE_KEY, oldRaw);
store.set(LAST_SAVED_AT_KEY, String(T - 86_400_000));

// Imported kingdom arrives as a transfer file (distinct gold marker).
const imported: any = createFreshGameState(T - 3_600_000, 11, createSeededRng(11));
imported.gold = 424242;
const text = JSON.stringify(buildSaveTransfer(serializeGameState(imported, T - 3_600_000), T));
const parsed = parseSaveTransfer(text);
ok(parsed.ok, 'transfer parses');
if (!parsed.ok) { console.log('ALL FAIL'); process.exit(1); }

// Gate 1+4+6: persist first; SAVE_KEY must already hold the new payload
// (exact read-back) before any dispatch/success could be announced.
mode = 'ok';
const persisted = persistImportedSave(parsed.save, T);
ok(persisted.ok, 'persist succeeds on healthy storage');
const onDisk = store.get(SAVE_KEY) ?? '';
ok(onDisk !== oldRaw && onDisk.length > 0, 'SAVE_KEY replaced before success');
const diskSave = JSON.parse(onDisk);
ok(diskSave.gold === 424242, 'SAVE_KEY holds imported kingdom', diskSave.gold);
ok(diskSave.lastSavedAt === T, 'lastSavedAt moved to import moment', diskSave.lastSavedAt);
ok(
  persisted.ok && JSON.stringify(persisted.save) === onDisk,
  'dispatched payload is byte-identical to persisted payload'
);
ok(store.get(LAST_SAVED_AT_KEY) === String(T), 'marker advanced after confirmed match');

// Gate 2: write throws => refusal, old kingdom + marker untouched.
store.set(SAVE_KEY, oldRaw);
store.set(LAST_SAVED_AT_KEY, String(T - 86_400_000));
mode = 'throw';
const refusedThrow = persistImportedSave(parsed.save, T + 1000);
ok(!refusedThrow.ok, 'quota throw refused, no success');
ok(store.get(SAVE_KEY) === oldRaw, 'old SAVE_KEY intact after throw');
ok(
  store.get(LAST_SAVED_AT_KEY) === String(T - 86_400_000),
  'marker not advanced on throw'
);

// Gate 3: silent drop => read-back mismatch refuses; marker stays.
mode = 'silent-drop';
const refusedDrop = persistImportedSave(parsed.save, T + 2000);
ok(!refusedDrop.ok, 'silent drop caught by read-back, no success');
ok(store.get(SAVE_KEY) === oldRaw, 'old SAVE_KEY intact after silent drop');
ok(
  store.get(LAST_SAVED_AT_KEY) === String(T - 86_400_000),
  'marker not advanced on silent drop'
);
mode = 'ok';

// Gate 5 + ordering in App.tsx: absence gate, golden pin, persist,
// then dispatch, then success return — in that literal order.
const app = readFileSync('src/App.tsx', 'utf8');
const handler = app.slice(app.indexOf('const handleImportSave'));
const order = [
  'absenceGateRef.current',
  'pinGoldenSave(latestStateRef.current, Date.now()) === null',
  'persistImportedSave(',
  "dispatch({ type: 'APPLY_GOLDEN_SAVE'",
  "return 'رجعت نسخة مملكتك من الملف.'",
].map((s) => handler.indexOf(s));
ok(order.every((i) => i >= 0), 'all import steps present', order);
ok(
  order.every((v, i) => i === 0 || v > order[i - 1]),
  'gate -> golden pin -> persist -> dispatch -> success order',
  order
);
ok(
  handler.includes('save: persisted.save'),
  'dispatch carries the persisted payload'
);

// Gate 7: 60-tick (1-minute) sim on the hydrated persisted payload.
let s: any = hydrateGameState(JSON.parse(onDisk));
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: T + i * 1000 } as never);
ok(s.citizens.length > 0, '1-min sim alive');
ok(
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
    s.population === s.citizens.length,
  '60 ticks sound'
);

if (fail) process.exit(1);
console.log('ALL PASS');
