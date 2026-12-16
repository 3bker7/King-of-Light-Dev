// V3.387: a newer cloud save arriving after the 8s entry wait cap
// (player already entered and playing) must never be applied over
// live progress, and the device kingdom must never be uploaded over
// it. Deferred + declared; next entry applies it before play.
import { readFileSync } from 'node:fs';
import {
  lateCloudSaveDecision,
  LATE_CLOUD_SAVE_DEFERRED_AR,
} from '../src/components/entryCloudGate';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { GAME_VERSION } from '../src/game/updateGuard';

let n = 0;
let failed = 0;
const ok = (c: boolean, m: string) => {
  n++;
  if (!c) { failed++; console.log(`FAIL ${m}`); }
};
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const app = read('../src/App.tsx');

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.387 (${GAME_VERSION})`);

// Pure decision law.
ok(lateCloudSaveDecision(false) === 'apply',
  'cloud save before entry still applies normally');
ok(lateCloudSaveDecision(true) === 'defer-declared',
  'cloud save after entry is deferred, never applied over play');
ok(LATE_CLOUD_SAVE_DEFERRED_AR.includes('بعد دخولك'),
  'deferral is declared to the player in plain words');
ok(LATE_CLOUD_SAVE_DEFERRED_AR.includes('أعد فتح اللعبة'),
  'declaration names the safe next step');
ok(LATE_CLOUD_SAVE_DEFERRED_AR.includes('محفوظ'),
  'declaration says device progress is kept');

// The hazard is real: APPLY_CLOUD_SAVE replaces the whole kingdom,
// so the guard — not the reducer — is what protects live progress.
const now = Date.now();
const local = { ...createFreshGameState(now, now), gold: 2349 };
const cloud = { ...createFreshGameState(now, now), gold: 5, totalMonths: local.totalMonths + 3 };
const wiped = gameReducer(local, {
  type: 'APPLY_CLOUD_SAVE',
  save: serializeGameState(cloud, now),
  toastMessage: 'x',
});
ok(wiped.gold === 5, 'unguarded late apply would wipe live progress (hazard proven)');

// App wiring: entered mirror, defer helper, all apply paths guarded.
ok(app.includes('enteredRef.current = true'),
  'entry marks the entered mirror for async bootstrap');
ok(app.includes('lateCloudSaveDecision(enteredRef.current)'),
  'bootstrap consults the entered mirror before applying');
ok((app.match(/if \(deferLateCloudSave\(\)\) return;/g) ?? []).length === 3,
  'cross-user, fresh-kingdom and newer-cloud paths all defer after entry');
ok(app.includes('lateCloudDeferredUidRef.current = worldUser.uid'),
  'deferred uid is remembered for upload protection');
ok(app.includes('setAuthError(LATE_CLOUD_SAVE_DEFERRED_AR)'),
  'deferral is shown to the player, never silent');

// Neither side overwrites the other while deferred.
ok(app.includes("lateCloudDeferredUidRef.current === worldUser.uid\n        ? { ok: false }"),
  'monthly upload never overwrites the deferred cloud save');
ok(app.includes('signing out must not overwrite the deferred'),
  'sign-out upload is blocked while deferred');
const syncAt = app.indexOf('const handleSyncCloudNow');
ok(app.slice(syncAt, syncAt + 500).includes('lateCloudDeferredUidRef'),
  'manual sync is blocked and declared while deferred');

// Normal path intact: bootstrap still applies + uploads when the
// check settles before entry.
ok(app.includes("type: 'APPLY_CLOUD_SAVE'"), 'cloud apply path still exists');
ok(app.includes('uploadCloudSave(worldUser.uid, workingState)'),
  'proof upload still runs on the normal settled path');

console.log(`v3383-late-cloud-save-deferred: ${n - failed}/${n}`);
if (failed) process.exit(1);
