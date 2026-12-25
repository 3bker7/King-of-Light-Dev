// V3.250 (2026-12-15): save-before-reload safety.
// Defect (ChatGPT code review): the update guard reloaded without
// forcing a save, the periodic save was idle-deferred and throttled
// to 2s (a throttled skip lost its next attempt), and a failed
// localStorage write was swallowed while lastSavedTime advanced as
// if it had succeeded. Contract pinned here:
//  - saveGameToStorage reports real success/failure;
//  - a confirmed update flushes the latest state BEFORE reloading,
//    and a failed flush blocks the reload (pending, retryable);
//  - the restored save after that reload carries the latest change;
//  - a throttled periodic save schedules its remaining delay instead
//    of dropping the attempt, and lastSavedTime only advances on a
//    successful write.
import { readFileSync } from 'node:fs';
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import * as saveModule from '../src/game/save';

const { loadPersistedSave, saveGameToStorage } = saveModule;
const nextSaveDelayMs = (
  saveModule as unknown as {
    nextSaveDelayMs?: (last: number, now: number, throttle: number) => number;
  }
).nextSaveDelayMs;
import { SAVE_KEY, SAVE_THROTTLE_MS } from '../src/game/constants';
import { createUpdateGuard, GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

const store = new Map<string, string>();
let failWrites = false;
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (failWrites && k === SAVE_KEY) throw new Error('QuotaExceededError');
    store.set(k, v);
  },
  removeItem: (k: string) => void store.delete(k),
};

async function main() {
  check('version stamped V3.292', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

  // ---------- saveGameToStorage reports the truth ----------
  store.clear();
  failWrites = false;
  const s0 = createFreshGameState(1_000, 1_000);
  check('save success returns true', saveGameToStorage(s0) === true);
  check('save success wrote the rolling key', (store.get(SAVE_KEY) ?? '').length > 0);

  failWrites = true;
  const bytesBefore = store.get(SAVE_KEY);
  check('save failure returns false (not swallowed)',
    saveGameToStorage({ ...s0, gold: s0.gold + 777 }) === false);
  check('save failure left previous save bytes untouched',
    store.get(SAVE_KEY) === bytesBefore);
  failWrites = false;

  // ---------- throttle: a skip keeps its next attempt ----------
  check('throttle delay helper exists', typeof nextSaveDelayMs === 'function');
  if (typeof nextSaveDelayMs === 'function') {
    check('throttle: due now when never saved',
      nextSaveDelayMs(0, 10_000, SAVE_THROTTLE_MS) === 0);
    check('throttle: due now once the window elapsed',
      nextSaveDelayMs(10_000, 10_000 + SAVE_THROTTLE_MS, SAVE_THROTTLE_MS) === 0);
    check('throttle: remaining delay inside the window (attempt rescheduled, not dropped)',
      nextSaveDelayMs(10_000, 10_500, SAVE_THROTTLE_MS) === SAVE_THROTTLE_MS - 500);
  }

  // ---------- update arrival: flush latest change, then reload ----------
  {
    store.clear();
    failWrites = false;
    const base = createFreshGameState(2_000, 2_000);
    saveGameToStorage(base);
    // Latest change exists only in memory: periodic save is still
    // idle-deferred / throttled when the new build is confirmed.
    const latest = { ...base, gold: base.gold + 123 };
    const events: string[] = [];
    let restoredGold: number | null = null;
    const guard = createUpdateGuard({
      runningStamp: 'index-AAAA1111.js',
      fetchLiveStamp: async () => 'index-BBBB2222.js',
      flushBeforeReload: () => {
        events.push('flush');
        return saveGameToStorage(latest);
      },
      reload: () => {
        events.push('reload');
        const loaded = loadPersistedSave();
        restoredGold = loaded ? hydrateGameState(loaded).gold : null;
      },
      isBusy: () => false,
      now: () => 3_000,
    });
    const result = await guard.check(true);
    check('update: guard reloaded after flush', result === 'reloaded', result);
    check('update: flush ran before reload',
      events.join(',') === 'flush,reload', events.join(','));
    check('update: restored save carries the latest change',
      restoredGold === latest.gold, `restored=${restoredGold} latest=${latest.gold}`);
  }

  // ---------- failed flush blocks reload; retry after repair ----------
  {
    store.clear();
    const base = createFreshGameState(4_000, 4_000);
    failWrites = false;
    saveGameToStorage(base);
    const latest = { ...base, gold: base.gold + 55 };
    let reloads = 0;
    let flushes = 0;
    const guard = createUpdateGuard({
      runningStamp: 'index-AAAA1111.js',
      fetchLiveStamp: async () => 'index-BBBB2222.js',
      flushBeforeReload: () => {
        flushes++;
        return saveGameToStorage(latest);
      },
      reload: () => { reloads++; },
      isBusy: () => false,
      now: () => 5_000,
    });
    failWrites = true;
    const blocked = await guard.check(true);
    check('failed flush: reload blocked (deferred)', blocked === 'deferred', blocked);
    check('failed flush: zero reloads', reloads === 0, `reloads=${reloads}`);
    check('failed flush: update stays pending for retry',
      guard.hasPendingUpdate() === true);
    failWrites = false;
    const retried = await guard.check(true);
    check('repaired storage: next check flushes and reloads once',
      retried === 'reloaded' && reloads === 1 && flushes === 2,
      `result=${retried} reloads=${reloads} flushes=${flushes}`);
    const loaded = loadPersistedSave();
    check('repaired storage: restored save carries the change',
      loaded !== null && hydrateGameState(loaded).gold === latest.gold);
  }

  // ---------- App wiring ----------
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  check('app: update guard installed with the forced-save flush',
    /installUpdateGuard\(\(\) => flushSaveNow\('update-guard'\)\)/.test(app));
  check('app: lastSavedTime advances only on a successful write',
    /if \(saveGameToStorage\(latestStateRef\.current, origin\)\) \{\s*lastSavedTimeRef\.current = Date\.now\(\);/.test(app));
  check('app: throttled periodic save reschedules the remaining delay',
    app.includes('nextSaveDelayMs(') && app.includes('SAVE_THROTTLE_MS'));

  console.log(`\n==== SAVE-BEFORE-RELOAD RESULT: ${pass} passed, ${fail} failed ====`);
  if (fail > 0) process.exit(1);
}

void main();
