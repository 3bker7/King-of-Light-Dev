// V3.2726: complete SAVE_KEY write diagnostics — original flush
// origin, seq/droppedRows, true UTF-8 bytes, diagnostic read-back,
// failure rows for clear/quarantine, and a 100% write-site inventory.
// Diagnostics only: a read-back mismatch never changes a return value.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks++; };

const store = new Map<string, string>();
let silentDrop = false;
let removeThrows = false;
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { if (!silentDrop) store.set(k, String(v)); },
  removeItem: (k: string) => {
    if (removeThrows) throw new Error('remove blocked');
    store.delete(k);
  },
};

const diag: any = await import('../src/game/saveWriteDiagnostics').catch(() => null);
ok(!!diag, 'diagnostics module exists');
ok(typeof diag?.utf8ByteLength === 'function', 'utf8ByteLength exported');
if (diag?.utf8ByteLength) {
  const samples = ['', 'abc', 'سلام', 'a😀b', '\ud800', '\udc00', 'é'];
  for (const s of samples) {
    ok(diag.utf8ByteLength(s) === new TextEncoder().encode(s).byteLength,
      `utf8 bytes exact for ${JSON.stringify(s)}`);
  }
  ok(diag.utf8ByteLength('سلام') > 'سلام'.length, 'Arabic bytes exceed chars');
}

const { createFreshGameState } = await import('../src/game/gameState');
const saveMod: any = await import('../src/game/save');
const { SAVE_KEY, TOTAL_CUBES } = await import('../src/game/constants');
const state = createFreshGameState(1_700_000_000_000, 4242);

// Normal write: read-back match, UTF-8 bytes, timing fields.
store.clear();
ok(saveMod.saveGameToStorage(state, 'autosave-idle') === true, 'normal save returns true');
let rows = diag.getSaveWriteDiagnostics();
let row = rows[rows.length - 1];
ok(row.source === 'autosave-idle', 'original flush origin recorded');
ok(row.readBack === 'match', 'read-back match recorded');
ok(row.afterBytes === new TextEncoder().encode(store.get(SAVE_KEY)!).byteLength,
  'afterBytes is true UTF-8');
ok(row.afterChars === store.get(SAVE_KEY)!.length, 'afterChars kept for continuity');
ok(row.afterBytes > row.afterChars, 'Arabic save bytes exceed chars');
ok(Number.isFinite(row.writeMs) && row.writeMs >= 0, 'writeMs finite');
ok(Number.isFinite(row.readBackMs) && row.readBackMs >= 0, 'readBackMs finite');
ok(Number.isInteger(row.seq) && row.seq >= 1, 'seq assigned');

// Silent-drop storage: mismatch is diagnostic only, return unchanged.
silentDrop = true;
ok(saveMod.saveGameToStorage(state, 'visibility-hidden') === true,
  'silent drop still returns true (zero behaviour change)');
silentDrop = false;
rows = diag.getSaveWriteDiagnostics();
row = rows[rows.length - 1];
ok(row.source === 'visibility-hidden' && row.readBack === 'mismatch',
  'silent drop recorded as read-back mismatch');
ok(row.ok === true, 'ok still means setItem did not throw');

// Ring: seq/droppedRows account for every row ever recorded.
for (let i = 0; i < 30; i++) {
  diag.recordSaveWrite({
    source: 'beforeunload', beforeBytes: i, afterBytes: i + 1,
    beforeChars: i, afterChars: i + 1, ok: true, readBack: 'match',
    writeMs: 0, readBackMs: 0,
  });
}
const meta = diag.getSaveWriteDiagnosticsMeta();
rows = diag.getSaveWriteDiagnostics();
ok(rows.length === 20, 'ring retained 20');
ok(meta.droppedRows + rows.length === meta.lastSeq, 'dropped + retained = lastSeq');
ok(rows[rows.length - 1].seq === meta.lastSeq, 'last retained seq is lastSeq');
ok(rows.every((r: any, i: number) => i === 0 || r.seq === rows[i - 1].seq + 1),
  'retained seq contiguous');
ok((globalThis as any).__noorSaveWriteMeta?.lastSeq === meta.lastSeq,
  'meta exposed on window');

// Clear failure is recorded; clear success verifies absence first.
removeThrows = true;
ok(saveMod.clearSavedGame() === false, 'clear failure returns false');
removeThrows = false;
rows = diag.getSaveWriteDiagnostics();
row = rows[rows.length - 1];
ok(row.source === 'clear' && row.ok === false, 'clear failure row recorded');
ok(saveMod.clearSavedGame() === true, 'clear success returns true');
rows = diag.getSaveWriteDiagnostics();
row = rows[rows.length - 1];
ok(row.source === 'clear' && row.ok === true && row.readBack === 'match' && row.afterBytes === 0,
  'clear success verified absent');

// Quarantine failure is recorded, tampered verdict unchanged.
const tampered = JSON.stringify({
  version: 3, bridges: [], systemNotices: [],
  cubes: Array.from({ length: TOTAL_CUBES }, () => ({})),
  warehouse: {}, gold: 1, integrity: 'v1:' + '0'.repeat(64),
});
store.set(SAVE_KEY, tampered);
removeThrows = true;
const q = saveMod.loadPersistedSaveWithStatus();
removeThrows = false;
ok(q.save === null && q.tampered === true, 'quarantine verdict unchanged on failure');
rows = diag.getSaveWriteDiagnostics();
row = rows[rows.length - 1];
ok(row.source === 'quarantine' && row.ok === false, 'quarantine failure row recorded');
ok(row.beforeBytes === new TextEncoder().encode(tampered).byteLength,
  'quarantine beforeBytes UTF-8');

// 100% inventory: literal SAVE_KEY write/remove sites are exactly four.
const files: string[] = [];
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(name)) files.push(p);
  }
};
walk('src');
files.push('index.html');
const sites: string[] = [];
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/localStorage\.(setItem|removeItem)\(\s*SAVE_KEY\b/g)) {
    sites.push(`${f}:${m[1]}`);
  }
  ok(!src.includes('localStorage.clear('), `${f} never localStorage.clear`);
}
ok(JSON.stringify(sites.sort()) === JSON.stringify([
  'src/game/goldenSave.ts:setItem',
  'src/game/save.ts:removeItem',
  'src/game/save.ts:removeItem',
  'src/game/save.ts:setItem',
]), `SAVE_KEY sites exactly inventoried, got ${sites.join(',')}`);

// Original flush origins wired at every caller; dead sources gone.
const appSrc = readFileSync('src/App.tsx', 'utf8');
for (const origin of ['autosave-idle', 'visibility-hidden', 'beforeunload',
  'identity-swap-preflush', 'update-guard']) {
  ok(appSrc.includes(`'${origin}'`), `App wires ${origin}`);
}
const diagSrc = readFileSync('src/game/saveWriteDiagnostics.ts', 'utf8');
ok(!diagSrc.includes("'flush'") && !diagSrc.includes("'autosave'"),
  'dead flush/autosave sources removed');
const goldenSrc = readFileSync('src/game/goldenSave.ts', 'utf8');
ok(goldenSrc.includes('readBack'), 'golden restore read-back recorded');
const guardSrc = readFileSync('src/game/updateGuard.ts', 'utf8');
ok(guardSrc.includes("GAME_VERSION = 'V3.2737'"), 'version V3.2734');

console.log(`v32726 save-write-diagnostics-complete: ${checks}/${checks}`);
