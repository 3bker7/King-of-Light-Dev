// V3.2732: pending entry identity must be bound to the account that
// chose it. Names written by account A must never be applied to account
// B after an account switch, and legacy unstamped keys must be dropped
// rather than applied to whoever signs in next.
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
ok(submit.includes('const uid = user?.uid;'), 'submit captures signed-in uid');
ok(submit.includes('if (uid) {'), 'pending identity written only with a uid');
ok(submit.includes('JSON.stringify({ uid, kingdomNameAr: cleanKingdom, rulerName: cleanRuler })'),
  'pending identity payload stamps uid with both names');
const uidGuard = submit.indexOf('if (uid) {');
ok(uidGuard >= 0 && uidGuard < submit.indexOf('localStorage.setItem'),
  'uid guard before pending-identity write');
ok(submit.indexOf("window.dispatchEvent(new Event('noor:identity-chosen'))") >
  submit.indexOf('localStorage.setItem'),
  'identity-chosen event still dispatched after write attempt');

const app = readFileSync('src/App.tsx', 'utf8');
const pendingStart = app.indexOf('// Entry experience (2026-12-05): apply the kingdom identity');
const pendingEnd = app.indexOf('const handleSyncCloudNow', pendingStart);
const pending = pendingStart >= 0 && pendingEnd > pendingStart
  ? app.slice(pendingStart, pendingEnd)
  : '';
ok(pending.length > 0, 'pending-identity consumer slice found');
ok(pending.includes('if (!onlineConfigEnabled || !worldUser || absenceGate) return;'),
  'consumer still defers while absence gate open');
ok(pending.includes('let parsed: { uid?: unknown; kingdomNameAr?: unknown; rulerName?: unknown } | null ='),
  'consumer parses stamped uid');
ok(pending.includes('uid?: unknown;'), 'consumer cast includes uid');
const mismatchGuard = pending.indexOf('if (parsed?.uid !== worldUser.uid) return;');
ok(mismatchGuard >= 0, 'consumer rejects mismatched or legacy unstamped uid');
ok(mismatchGuard >= 0 &&
  pending.indexOf("localStorage.removeItem('noor:pending-identity')") < mismatchGuard,
  'mismatched or legacy key is removed before rejection');
ok(mismatchGuard >= 0 &&
  mismatchGuard < pending.indexOf('handleUpdateWorldProfile(kingdomNameAr, rulerName)'),
  'uid mismatch rejected before profile dispatch');
const innerGate = pending.indexOf('if (absenceGateRef.current) return;');
ok(innerGate >= 0 && innerGate < pending.indexOf("localStorage.getItem('noor:pending-identity')"),
  'absence gate still checked before reading key');
ok(pending.includes('applyPendingIdentity();'),
  'matching identity still consumed when effect runs');
ok(pending.includes("window.addEventListener('noor:identity-chosen', applyPendingIdentity)"),
  'identity-chosen listener kept');

const guardSrc = readFileSync('src/game/updateGuard.ts', 'utf8');
ok(guardSrc.includes("GAME_VERSION = 'V3.2732'"), 'version V3.2732');

console.log(`v32732 pending-identity-uid: ${pass} pass, ${fails.length} FAIL`);
for (const f of fails) console.log(`FAIL ${f}`);
if (fails.length) process.exit(1);
