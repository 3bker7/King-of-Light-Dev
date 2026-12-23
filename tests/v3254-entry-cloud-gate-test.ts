// V3.254: entry waits for the signed-in cloud-save check/download.
// A pending check blocks «دخول المملكة» (and the story after explicit
// login); a visible failure or the wait cap lets the player continue
// with the on-device kingdom instead of trapping them forever. A WebGL
// failure is a world-error signal, never world-ready.
import { readFileSync } from 'node:fs';
import {
  ENTRY_CLOUD_WAIT_CAP_MS,
  entryCloudGateFor,
  entryCloudGateNoteAr,
} from '../src/components/entryCloudGate';
import { GAME_VERSION } from '../src/game/updateGuard';

let n = 0;
let failed = 0;
const ok = (c: boolean, m: string) => {
  n++;
  if (!c) { failed++; console.log(`FAIL ${m}`); }
};
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const app = read('../src/App.tsx');
const entry = read('../src/components/EntryExperience.tsx');
const canvas = read('../src/components/WorldCanvas.tsx');

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

// Pure gate law.
ok(entryCloudGateFor(null, null) === 'not-required', 'guest entry needs no cloud check');
ok(entryCloudGateFor('u1', null) === 'pending', 'signed-in user with no settled check waits');
ok(entryCloudGateFor('u1', { uid: 'other', status: 'ready', epoch: 0 }) === 'pending',
  'another user\'s settled check never opens this user\'s door');
ok(entryCloudGateFor('u1', { uid: 'u1', status: 'pending', epoch: 0 }) === 'pending', 'pending check blocks entry');
ok(entryCloudGateFor('u1', { uid: 'u1', status: 'ready', epoch: 0 }) === 'ready', 'completed check/download opens entry');
ok(entryCloudGateFor('u1', { uid: 'u1', status: 'failed', epoch: 0 }) === 'failed', 'failed check is its own visible state');
ok(ENTRY_CLOUD_WAIT_CAP_MS > 0 && ENTRY_CLOUD_WAIT_CAP_MS <= 15000,
  `cloud wait is capped, never forever (${ENTRY_CLOUD_WAIT_CAP_MS}ms)`);
ok(entryCloudGateNoteAr('pending').includes('بنشوف حفظ حسابك'), 'pending state is shown to the player');
ok(entryCloudGateNoteAr('failed').includes('ما قدرناش نشوف حفظ حسابك'), 'failure state is shown to the player');
ok(entryCloudGateNoteAr('timed-out').includes('اتأخرت رؤية حفظ حسابك'), 'timeout state is shown to the player');
ok(entryCloudGateNoteAr('ready') === '', 'ready needs no warning');
ok(entryCloudGateNoteAr('not-required') === '', 'guest needs no cloud warning');

// App owns the real bootstrap result and hands it to the entry door.
ok(app.includes('entryCloudGate={entryCloudGate}'), 'App passes the cloud gate to EntryExperience');
ok(app.includes("applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'pending', epoch: gateEpoch }"),
  'bootstrap marks this user\'s cloud check pending');
ok(app.includes("applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'failed', epoch: gateEpoch }"),
  'bootstrap marks a failed cloud check failed');
ok(app.includes("applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'ready', epoch: gateEpoch }"),
  'bootstrap marks entry ready only after check/download settles');
const readyAt = app.indexOf("applyEntryCloudGate(prev, { uid: worldUser.uid, status: 'ready', epoch: gateEpoch }");
const proofAt = app.indexOf('const proofUpload = await uploadCloudSave');
ok(readyAt > 0 && proofAt > readyAt,
  'entry opens after download/apply, before the separate proof upload');

// Entry door enforces it on every enter path, story included.
ok(entry.includes('entryCloudGateFor(user?.uid ?? null, entryCloudGate, entryEpoch)'),
  'entry derives the gate for the actual signed-in user');
ok(entry.includes('if (!loaded || leaving || entering || storyQueue || awaitStartPlay || cloudGateBlocksEntry) return;'),
  'enterKingdom refuses while the cloud check is pending');
ok(entry.includes('disabled={cloudGateBlocksEntry}'), 'entry buttons are disabled while pending');
ok(entry.includes('entryCloudGateNoteAr(cloudGate)'), 'entry shows the cloud gate state');
ok(entry.includes('ENTRY_CLOUD_WAIT_CAP_MS'), 'entry caps the cloud wait');
ok(entry.includes('applyEntryTimeoutProof(prev, uid, epoch,'), 'timeout is remembered per user and epoch');
ok(entry.includes('cloudGateBlocksEntry) return;') && entry.includes('signedInThisEntry'),
  'explicit-login story also waits for the cloud check');
ok(entry.includes('دخول المملكة'), 'exact enter text remains');
ok(entry.includes('ENTERING_KINGDOM_TEXT'), 'exact entering text remains wired');
ok(entry.includes('START_PLAY_TEXT'), 'exact start-play text remains wired');
ok(entry.includes('lorePartsUpToLevel(playerLevelRef.current)'),
  'story remains capped by the latest player level');

// World ready vs world error are separate signals.
ok(canvas.includes("window.dispatchEvent(new Event('noor:world-ready'))"),
  'successful engine still signals world-ready');
ok(canvas.includes("window.dispatchEvent(new Event('noor:world-error'))"),
  'WebGL failure signals world-error');
ok(canvas.includes('window.__noorWorldError = true'), 'WebGL failure is remembered as error');
const catchAt = canvas.indexOf('} catch {');
const catchBlock = canvas.slice(catchAt, catchAt + 500);
ok(!catchBlock.includes('noor:world-ready') && !catchBlock.includes('__noorWorldReady = true'),
  'WebGL failure never claims world-ready');
ok(entry.includes("eventRejectPromise('noor:world-error')"),
  'entry treats world-error as a failed step, not a ready one');
ok(entry.includes('window.__noorWorldError'), 'entry honours an already-failed world');

console.log(`v3254-entry-cloud-gate: ${n - failed}/${n}`);
if (failed) process.exit(1);
