// V3.2732: pending entry identity must be bound to the account that
// chose it. Names written by account A must never be applied to account
// B after an account switch, and legacy unstamped keys must be dropped
// rather than applied to whoever signs in next. V3.2734: writer and
// consumer extracted to src/game/pendingIdentity.ts; the behavioural
// proof lives in v32734, these pins keep the wiring honest.
import { readFileSync } from 'node:fs';
let pass = 0;
const fails: string[] = [];
const ok = (c: boolean, m: string) => { if (c) pass++; else fails.push(m); };

const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const submitStart = entry.indexOf('const submitIdentity');
const submitEnd = entry.indexOf('if (gone) return null;', submitStart);
const submit = submitStart >= 0 && submitEnd > submitStart
  ? entry.slice(submitStart, submitEnd)
  : '';
ok(submit.length > 0, 'submitIdentity slice found');
ok(submit.includes('writePendingIdentity(localStorage, user?.uid, cleanKingdom, cleanRuler)'),
  'submit writes through shared uid-stamping writer');
ok(submit.indexOf("window.dispatchEvent(new Event('noor:identity-chosen'))") >
  submit.indexOf('writePendingIdentity('),
  'identity-chosen event still dispatched after write attempt');

const mod = readFileSync('src/game/pendingIdentity.ts', 'utf8');
ok(mod.includes("export const PENDING_IDENTITY_KEY = 'noor:pending-identity';"),
  'key literal single-sourced in shared module');
ok(mod.includes('if (!uid) return false;'), 'pending identity written only with a uid');
ok(mod.includes('JSON.stringify({ uid, kingdomNameAr, rulerName })'),
  'pending identity payload stamps uid with both names');
ok(mod.indexOf('if (!uid) return false;') < mod.indexOf('storage.setItem('),
  'uid guard before pending-identity write');
ok(mod.includes("if (absenceGateOpen) return { status: 'deferred' };"),
  'consumer defers while absence gate open');
ok(mod.includes('let parsed: { uid?: unknown; kingdomNameAr?: unknown; rulerName?: unknown } | null ='),
  'consumer parses stamped uid');
const mismatchGuard = mod.indexOf("if (parsed?.uid !== uid) return { status: 'rejected' };");
ok(mismatchGuard >= 0, 'consumer rejects mismatched or legacy unstamped uid');
ok(mismatchGuard >= 0 &&
  mod.indexOf('storage.removeItem(PENDING_IDENTITY_KEY)') < mismatchGuard,
  'mismatched or legacy key is removed before rejection');

const app = readFileSync('src/App.tsx', 'utf8');
const pendingStart = app.indexOf('// Entry experience (2026-12-05): apply the kingdom identity');
const pendingEnd = app.indexOf('const handleSyncCloudNow', pendingStart);
const pending = pendingStart >= 0 && pendingEnd > pendingStart
  ? app.slice(pendingStart, pendingEnd)
  : '';
ok(pending.length > 0, 'pending-identity consumer slice found');
ok(pending.includes('if (!onlineConfigEnabled || !worldUser || absenceGate) return;'),
  'consumer still defers while absence gate open');
const innerGate = pending.indexOf('if (absenceGateRef.current) return;');
ok(innerGate >= 0 && innerGate < pending.indexOf('consumePendingIdentity('),
  'absence gate still checked before consuming key');
ok(pending.indexOf('consumePendingIdentity(') >= 0 &&
  pending.indexOf('consumePendingIdentity(') <
    pending.indexOf('handleUpdateWorldProfile(kingdomNameAr, rulerName)'),
  'uid mismatch rejected before profile dispatch');
ok(pending.includes("if (result.status !== 'applied') return;"),
  'only applied identity reaches profile path');
ok(pending.includes('applyPendingIdentity();'),
  'matching identity still consumed when effect runs');
ok(pending.includes("window.addEventListener('noor:identity-chosen', applyPendingIdentity)"),
  'identity-chosen listener kept');

const guardSrc = readFileSync('src/game/updateGuard.ts', 'utf8');
ok(guardSrc.includes("GAME_VERSION = 'V3.2737'"), 'version V3.2734');

console.log(`v32732 pending-identity-uid: ${pass} pass, ${fails.length} FAIL`);
for (const f of fails) console.log(`FAIL ${f}`);
if (fails.length) process.exit(1);
