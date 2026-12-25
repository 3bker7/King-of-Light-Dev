// V3.2724: profile/pending-identity writes must respect the absence
// gate. While tick/save/cloud are frozen for trusted-time settling,
// handleUpdateWorldProfile must refuse before dispatch/storage/registry,
// and the pending-identity effect must neither delete nor apply its key
// until the gate closes (then it consumes exactly once, key removed).
import { readFileSync } from 'node:fs';
let pass = 0;
const fails: string[] = [];
const ok = (c: boolean, m: string) => { if (c) pass++; else fails.push(m); };

const app = readFileSync('src/App.tsx', 'utf8');
const hStart = app.indexOf('const handleUpdateWorldProfile');
const hEnd = app.indexOf('// Entry experience (2026-12-05): apply the kingdom identity', hStart);
const handle = hStart >= 0 && hEnd > hStart ? app.slice(hStart, hEnd) : '';
ok(handle.length > 0, 'handleUpdateWorldProfile slice found');
const guardIdx = handle.indexOf('absenceGateRef.current');
ok(guardIdx >= 0, 'handle checks absence gate');
ok(guardIdx >= 0 && guardIdx < handle.indexOf("type: 'SET_WORLD_PROFILE'"),
  'gate refusal before dispatch');
ok(guardIdx >= 0 && guardIdx < handle.indexOf('saveGameToStorage'),
  'gate refusal before storage write');
ok(guardIdx >= 0 && guardIdx < handle.indexOf('updateWorldKingdomRegistry'),
  'gate refusal before registry write');
const guardBlock = guardIdx >= 0 ? handle.slice(guardIdx, guardIdx + 260) : '';
ok(/ok:\s*false/.test(guardBlock), 'gate refusal returns ok:false');
const msg = guardBlock.match(/messageAr:\s*'([^']+)'/)?.[1] ?? '';
ok(msg.length > 0 && /[\u0600-\u06FF]/.test(msg), 'gate refusal Arabic message');
ok(msg.length > 0 && msg.trim().split(/\s+/).length < 12,
  'gate refusal message under 12 words');

const pStart = app.indexOf('// Entry experience (2026-12-05): apply the kingdom identity');
const pEnd = app.indexOf('const handleSyncCloudNow', pStart);
const pending = pStart >= 0 && pEnd > pStart ? app.slice(pStart, pEnd) : '';
ok(pending.length > 0, 'pending-identity slice found');
ok(pending.includes('if (!onlineConfigEnabled || !worldUser || absenceGate) return;'),
  'pending effect defers while gate open (cloud-bootstrap pattern)');
ok(pending.includes('}, [onlineConfigEnabled, worldUser, absenceGate]);'),
  'absenceGate in pending effect deps: re-runs once gate closes');
const innerGuard = pending.indexOf('if (absenceGateRef.current) return;');
ok(innerGuard >= 0, 'applyPendingIdentity inner gate guard');
ok(innerGuard >= 0 && innerGuard < pending.indexOf("localStorage.getItem('noor:pending-identity')"),
  'inner guard before reading key');
ok(innerGuard >= 0 && innerGuard < pending.indexOf("localStorage.removeItem('noor:pending-identity')"),
  'key not deleted while gate open');
ok(innerGuard >= 0 && innerGuard < pending.indexOf('handleUpdateWorldProfile(kingdomNameAr, rulerName)'),
  'identity not applied while gate open');
ok(pending.includes('applyPendingIdentity();'),
  'effect body consumes on (re)run after gate closes');
ok(pending.includes("window.addEventListener('noor:identity-chosen', applyPendingIdentity)"),
  'identity-chosen listener kept');

const guardSrc = readFileSync('src/game/updateGuard.ts', 'utf8');
ok(guardSrc.includes("GAME_VERSION = 'V3.2728'"), 'version V3.2728');

console.log(`v32724 profile-absence-gate: ${pass} pass, ${fails.length} FAIL`);
for (const f of fails) console.log(`FAIL ${f}`);
if (fails.length) process.exit(1);
