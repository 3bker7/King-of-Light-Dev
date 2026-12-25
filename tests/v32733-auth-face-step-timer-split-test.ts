// V3.2734 — auth face/step timer split.
// Defect: one 2500ms timer both fired the «الاتصال بطيء»
// face and closed the auth step as timeout, while live
// auth genuinely settled ready at ~3.6-4.2s repeatedly
// (firstOutcome timeout then late ready). The face keeps
// its 2500ms latch; only a separate 5000ms timer may
// close the step as timeout. Neither timer mints truth.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const e = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const b = readFileSync('src/components/bootMilestone.ts', 'utf8');
ok('step close cap constant 5000', /const AUTH_STEP_CLOSE_CAP_MS = 5000;/.test(e));
ok('shared auth cap unchanged 2500', /auth: 2500,/.test(b));
const faceAt = e.indexOf('faceTimer = window.setTimeout');
const face = faceAt >= 0 ? e.slice(faceAt, faceAt + 500) : '';
ok('face timer exists at shared cap', face.includes('}, BOOT_STEP_CAPS_MS.auth);'));
ok('face timer sets latch on legs', face.includes('setAuthFaceTimedOut(true)') && /authAnswered && redirectSettled/.test(face) && face.includes('!bootUserRef.current'));
ok('face timer never closes step', !face.includes('markDone') && !face.includes('recordBootUnitSettle') && !face.includes('setAuthTimedOut(true)'));
ok('face timer never mints truth', !face.includes('setAuthResolved'));
const capAt = e.indexOf('capTimer = window.setTimeout');
const cap = capAt >= 0 ? e.slice(capAt, capAt + 500) : '';
ok('step timer at close cap', cap.includes('}, AUTH_STEP_CLOSE_CAP_MS);'));
ok('step timer alone records timeout', cap.includes("recordBootUnitSettle('auth', 'timeout')") && cap.includes('setAuthTimedOut(true)') && cap.includes("markDone('auth')"));
ok('step timer never mints truth', !cap.includes('setAuthResolved'));
ok('both timers cleared together', (e.match(/window\.clearTimeout\(faceTimer\);/g) ?? []).length >= 4
  && (e.match(/window\.clearTimeout\(capTimer\);/g) ?? []).length >= 4);
ok('authPending keyed on face', e.includes('const authPending = onlineEnabled && !user && !authFaceSettled;'));
ok('authPending not keyed on step', !e.includes('const authPending = onlineEnabled && !done.auth'));
ok('version V3.2734', readFileSync('src/game/updateGuard.ts', 'utf8').includes("GAME_VERSION = 'V3.2734'"));
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32733 ok ${pass}/${pass}`);
if (fail) process.exit(1);
