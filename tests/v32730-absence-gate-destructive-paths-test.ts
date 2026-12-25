// V3.2730: destructive / uploading paths must respect the absence
// gate. While tick/save/cloud are frozen for trusted-time settling,
// sign-out, sync-now, new-game, import and golden-restore must refuse
// before any upload, clear, pin, dispatch or sign-out side effect —
// otherwise pre-settlement state overwrites the gate anchor or the
// later settlement resurrects a replaced kingdom.
import { readFileSync } from 'node:fs';
let pass = 0;
const fails: string[] = [];
const ok = (c: boolean, m: string) => { if (c) pass++; else fails.push(m); };

const app = readFileSync('src/App.tsx', 'utf8');
const modals = readFileSync('src/components/Modals.tsx', 'utf8');

const slice = (startMark: string, endMark: string) => {
  const s = app.indexOf(startMark);
  const e = s >= 0 ? app.indexOf(endMark, s) : -1;
  return s >= 0 && e > s ? app.slice(s, e) : '';
};
const before = (hay: string, a: string, b: string) => {
  const ia = hay.indexOf(a);
  const ib = hay.indexOf(b);
  return ia >= 0 && ib >= 0 && ia < ib;
};
const MSG = 'استنى تأكيد وقت الغياب، وحاول تاني.';
ok(MSG.trim().split(/\s+/).length < 12, 'refusal message under 12 words');

// 1) sign-out: refuse before epoch bump / busy / upload / signOut.
const signOut = slice('const handleSignOutWorld', '// V3.269 settings-save honesty');
ok(signOut.length > 0, 'handleSignOutWorld slice found');
ok(before(signOut, 'absenceGateRef.current', '++authEpochRef.current'),
  'sign-out gate refusal before epoch bump');
ok(before(signOut, 'absenceGateRef.current', 'setAuthBusy(true)'),
  'sign-out gate refusal before busy flag');
ok(before(signOut, 'absenceGateRef.current', 'uploadCloudSave'),
  'sign-out gate refusal before upload');
ok(before(signOut, 'absenceGateRef.current', 'signOutWorld()'),
  'sign-out gate refusal before signOut');
ok(signOut.includes(MSG), 'sign-out refusal Arabic message');

// 2) sync-now: refuse before pending status / upload.
const sync = slice('const handleSyncCloudNow', '// Prompt 8 Part 2');
ok(sync.length > 0, 'handleSyncCloudNow slice found');
ok(before(sync, 'absenceGateRef.current', "setCloudSyncStatus('pending')"),
  'sync gate refusal before pending status');
ok(before(sync, 'absenceGateRef.current', 'uploadCloudSave'),
  'sync gate refusal before upload');
ok(sync.includes(MSG), 'sync refusal Arabic message');

// 3) new-game: refuse (false) before clearing the save.
const newGame = slice('const handleNewGame', 'const handlePinGolden');
ok(newGame.length > 0, 'handleNewGame slice found');
ok(before(newGame, 'absenceGateRef.current', 'clearSavedGame'),
  'new-game gate refusal before clear');
ok(/absenceGateRef\.current\) return false;/.test(newGame),
  'new-game gate refusal returns false');
ok(before(newGame, 'absenceGateRef.current', "dispatch({ type: 'NEW_GAME' })"),
  'new-game gate refusal before dispatch');

// 4) import: refuse with message before parse / pin / dispatch.
const imp = slice('const handleImportSave', 'const handleRestoreGolden');
ok(imp.length > 0, 'handleImportSave slice found');
ok(before(imp, 'absenceGateRef.current', 'parseSaveTransfer'),
  'import gate refusal before parse');
ok(before(imp, 'absenceGateRef.current', 'pinGoldenSave'),
  'import gate refusal before golden pin');
ok(before(imp, 'absenceGateRef.current', 'APPLY_GOLDEN_SAVE'),
  'import gate refusal before dispatch');
ok(imp.includes(MSG), 'import refusal Arabic message');

// 5) golden-restore: refuse with a named status before restore write.
const restore = slice('const handleRestoreGolden', 'const handleCloseLevel2Modal');
ok(restore.length > 0, 'handleRestoreGolden slice found');
ok(before(restore, 'absenceGateRef.current', 'restoreGoldenSave'),
  'restore gate refusal before golden write');
ok(restore.includes("return 'absence-gate';"),
  'restore gate refusal named status');
ok(before(restore, 'absenceGateRef.current', 'APPLY_GOLDEN_SAVE'),
  'restore gate refusal before dispatch');
// The modal must surface that status honestly, not as write-failed.
ok(modals.includes("status === 'absence-gate'"),
  'modal handles absence-gate status');
ok(modals.includes(MSG), 'modal absence-gate Arabic message');

const guardSrc = readFileSync('src/game/updateGuard.ts', 'utf8');
ok(guardSrc.includes("GAME_VERSION = 'V3.2731'"), 'version V3.2731');

console.log(`v32730 absence-gate-destructive-paths: ${pass} pass, ${fails.length} FAIL`);
for (const f of fails) console.log(`FAIL ${f}`);
if (fails.length) process.exit(1);
