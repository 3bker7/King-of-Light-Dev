// V3.2721 — auth timeout face latch (strengthened guard).
// Defect: cap set authTimedOut but face keyed on authResolved
// alone; null callback settled step so cap never fired while
// redirect hung; late null callback cleared timeout face.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const e = readFileSync('src/components/EntryExperience.tsx', 'utf8');
// V3.2734: face latch lives on its own timer now.
const capAt = e.indexOf('faceTimer = window.setTimeout');
const cap = e.slice(capAt, capAt + 420);
ok('cap sets face latch', cap.includes('setAuthFaceTimedOut(true)'));
ok('cap face fires on legs, not only step', /authAnswered && redirectSettled/.test(cap) && !cap.includes('authStepSettledRef.current = true'));
ok('cap never mints auth truth', !cap.includes('setAuthResolved'));
ok('cap user-present exception', cap.includes('!bootUserRef.current'));
ok('derived authFaceSettled', e.includes('const authFaceSettled = authResolved || (authFaceTimedOut && !user);'));
const w = e.slice(e.indexOf('entry-state-welcome'), e.indexOf('entry-state-welcome') + 2600);
ok('title distinct timeout wording', w.includes("authFaceSettled ? 'الاتصال بطيء'"));
ok('copy distinct timeout wording', w.includes('تقدر تدخل كضيف أو تسجّل دخولك.'));
ok('list + aria on face latch', w.includes('aria-hidden={!authFaceSettled}') && /entry-feature-list[^`]*\$\{authFaceSettled/.test(w));
ok('note on face latch + no user', e.includes('authFaceTimedOut && !authResolved && !user'));
ok('late null callback cannot clear flags', !/else maybeResolveAuth\(\);[\s\S]{0,300}setAuthTimedOut\(false\)/.test(e));
ok('clear only via helper on resolve/user', (e.match(/clearAuthTimeoutFlags\(\)/g) ?? []).length >= 3 && e.includes('const clearAuthTimeoutFlags'));
ok('redirect user settles unit ready', /noteBootUser\(\);\s*clearAuthTimeoutFlags\(\);\s*recordBootUnitSettle\('auth', 'ready'\)/.test(e));
ok('unit timeout meaning kept', e.includes("auth: done.auth && !authTimedOut"));
ok('door not delayed', e.includes('disabled={!loaded || cloudGateBlocksEntry}'));
ok('version V3.2735', readFileSync('src/game/updateGuard.ts', 'utf8').includes("GAME_VERSION = 'V3.2735'"));
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32721 ok ${pass}/${pass}`);
if (fail) process.exit(1);
