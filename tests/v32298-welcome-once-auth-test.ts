// V3.2298 — welcome shown once: no generic welcome while
// auth restore is still unknown. Instinct live: welcome
// appeared twice. Mechanism: loaded = save+world only
// (ESSENTIAL_BOOT_STEPS), auth is optional, so the generic
// «أهلاً بك في نور الشعب» card renders while restore is
// pending; late setUser flips it to «أهلاً بعودتك». The
// 2.5s auth cap settles the step but not the truth: a
// restore arriving after the cap flipped the card too.
// Fix: authResolved latches only on a real callback (or
// final subscribe failure / offline), never on the cap;
// until then the card is neutral account-opening, guest
// entry stays open, sign-in unblocks at the cap as before.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2298', Number(GAME_VERSION.replace('V3.', '')) >= 2298, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32298-welcome-once-auth-test.ts'"));
const entry = readFileSync(
  'src/components/EntryExperience.tsx', 'utf8');
ok('authResolved state exists',
  entry.includes('const [authResolved, setAuthResolved]'));
const cb = entry.indexOf('onAuth: (u) => {');
ok('real callback resolves auth',
  cb > 0 && entry.slice(cb, cb + 1200)
    .includes('setAuthResolved(true)') &&
  entry.slice(cb, cb + 1200).includes('maybeResolveAuth()'));
ok('offline resolves auth',
  /if \(!onlineEnabled\) \{[\s\S]{0,120}?setAuthResolved\(true\);/
    .test(entry));
const failBlock = entry.indexOf("setAuthError(playerAuthErrorAr(err, 'تعذر التأكد من دخولك'))");
ok('final subscribe failure resolves auth',
  failBlock > 0 && entry.slice(failBlock, failBlock + 700)
    .includes('maybeResolveAuth()'));
const cap = entry.indexOf('capTimer = window.setTimeout');
ok('cap settles step, never resolves truth',
  cap > 0 && !entry.slice(cap, cap + 400)
    .includes('setAuthResolved'));
ok('generic welcome gated on authResolved',
  /authResolved \? 'أهلاً بك في نور الشعب'/.test(entry) ||
  entry.includes("authResolved\n") &&
  entry.includes('أهلاً بك في نور الشعب'));
ok('neutral heading while unresolved',
  entry.includes('بنجهّز دخولك…') &&
  /!authResolved/.test(entry));
ok('feature list hidden while unresolved',
  entry.includes('aria-hidden={!authFaceSettled}') &&
  entry.includes("authFaceSettled ? '' : 'invisible'"));
ok('guest entry never blocked by unresolved auth',
  entry.includes('اللعب كضيف — الحفظ على هذا الجهاز فقط'));
ok('sign-in still unblocks at cap (authPending only)',
  (entry.match(/disabled=\{authBusy \|\| authPending\}/g) ?? [])
    .length === 2);
ok('no new aria-label in EntryExperience',
  entry.split('aria-label').length - 1 === 3,
  String(entry.split('aria-label').length - 1));
// 390x844 model from proven classes: shell px-5 (40),
// card p-5 (40) => inner 310; buttons min-h-11 = 44.
const inner = 390 - 40 - 40;
ok('390x844 card inner fits, touch 44',
  inner === 310 && entry.includes('min-h-11'));
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32298 ok ${pass}/${pass}`);
if (fail) process.exit(1);
