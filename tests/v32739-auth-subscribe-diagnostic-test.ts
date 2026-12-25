// V3.2739 — Auth subscribe holder diagnostic only.
// Instinct V3.2738: persistence row 0.2-0.9ms,
// ready 10/10 timeout 0/10, cold auth median
// 387.5ms but warm median 3569.3ms; subscribe
// 3.245-3.399s in 3/5 warm. SDK source leaves two
// holders: proactive resolver iframe on
// mobile/Safari/iOS, or stored-user reload
// (getIdToken + accounts:lookup) before first
// callback. Name which one live before any
// resolver-on-demand change. No behaviour, cap,
// face, save, identity, economy, movement or
// player-word change; no uid is recorded.
import { readFileSync } from 'node:fs';
import {
  BOOT_UNITS,
  classifyAuthDiagnosticUa,
  recordAuthDiagnostic,
} from '../src/components/bootMilestone';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('android ua classifies mobile',
  classifyAuthDiagnosticUa(
    'Mozilla/5.0 (Linux; Android 14; Pixel) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36') === 'mobile');
ok('iphone ua classifies mobile',
  classifyAuthDiagnosticUa(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit/605 Version/17 Mobile/15 Safari/604') === 'mobile');
ok('desktop safari classifies safari',
  classifyAuthDiagnosticUa(
    'Mozilla/5.0 (Macintosh; Intel Mac OS X) AppleWebKit/605 Version/17 Safari/605') === 'safari');
ok('desktop chrome classifies desktop',
  classifyAuthDiagnosticUa(
    'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120 Safari/537.36') === 'desktop');
ok('empty ua classifies unknown',
  classifyAuthDiagnosticUa('') === 'unknown'
  && classifyAuthDiagnosticUa(undefined) === 'unknown');

recordAuthDiagnostic({
  uaClass: 'mobile',
  redirectMarkerPresent: false,
});
recordAuthDiagnostic({ firstCallbackUserPresent: true });
recordAuthDiagnostic({ firstCallbackUserPresent: false });
recordAuthDiagnostic({ redirectResult: 'null' });
const diag = (globalThis as any).__noorAuthDiagnostic;
ok('diagnostic published in memory only',
  !!diag && diag.uaClass === 'mobile'
  && diag.redirectMarkerPresent === false
  && diag.redirectResult === 'null');
ok('first callback user presence is first-only',
  diag?.firstCallbackUserPresent === true);
ok('diagnostic carries no uid or identity fields',
  !!diag && !('uid' in diag) && !('email' in diag)
  && !('displayName' in diag));

const entry = readFileSync(
  'src/components/EntryExperience.tsx', 'utf8');
const worldAuth = readFileSync('src/net/worldAuth.ts', 'utf8');
const firebase = readFileSync('src/net/firebase.ts', 'utf8');

ok('auth-redirect row outside BOOT_UNITS',
  !BOOT_UNITS.some((u) => u.id === 'auth-redirect'));
const redirectStart = entry.indexOf(
  "recordBootUnitStart('auth-redirect');");
const completeAt = entry.indexOf(
  'void completeGoogleRedirectSignIn()');
ok('auth-redirect starts before redirect completion',
  redirectStart >= 0 && completeAt > redirectStart);
ok('auth-redirect settles ready and failed',
  entry.includes("recordBootUnitSettle('auth-redirect', 'ready');")
  && entry.includes("recordBootUnitSettle('auth-redirect', 'failed');"));
ok('redirect result class recorded without uid',
  entry.includes("redirectResult: u ? 'user' : 'null'")
  && entry.includes("redirectResult: 'error'"));
ok('ua class and marker peek recorded at auth effect',
  entry.includes('classifyAuthDiagnosticUa(navigator.userAgent)')
  && entry.includes('hasRedirectSignInPending()'));
ok('first callback presence recorded from callback user',
  entry.includes('firstCallbackUserPresent: !!u'));

const peekAt = worldAuth.indexOf(
  'export function hasRedirectSignInPending');
const peekFn = peekAt >= 0
  ? worldAuth.slice(peekAt, peekAt + 420) : '';
ok('marker peek never consumes the marker',
  peekFn.includes('localStorage.getItem(REDIRECT_PENDING_KEY)')
  && !peekFn.includes('removeItem'));
ok('redirect completion remains unconditional',
  entry.includes('void completeGoogleRedirectSignIn()')
  && !entry.includes('hasRedirectSignInPending() &&'));
ok('resolver remains configured at initializeAuth',
  firebase.includes(
    'popupRedirectResolver: browserPopupRedirectResolver,'));

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
