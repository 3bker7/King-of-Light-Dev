// V3.433 App Check prep (AUD-16): key name consistent across code,
// env example and runbook; client fails closed on a broken key;
// enforcement order documented with the lockout warning; nothing
// claims AUD-16 closed before the no-token 403 proof.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped (${GAME_VERSION})`);

const code = read('../src/net/firebase.ts');
const env = read('../.env.example');
const doc = read('../docs/app-check/README.md');

ok(code.includes('VITE_FIREBASE_APPCHECK_SITE_KEY'), 'code reads the site-key env');
ok(env.includes('VITE_FIREBASE_APPCHECK_SITE_KEY='), 'env example documents the key');
ok(!/VITE_FIREBASE_APPCHECK_SITE_KEY=\S/.test(env), 'no real key committed in env example');
ok(code.includes('ReCaptchaV3Provider') && code.includes('isTokenAutoRefreshEnabled: true'),
  'reCAPTCHA v3 provider with auto-refresh');
ok(code.indexOf('initializeAppCheck') < code.indexOf('getAuth(app)'),
  'App Check initializes before Auth use');
ok(doc.includes('Enforce') && doc.includes('locks out'),
  'runbook warns enforcing early locks out clients');
ok(doc.includes('403') && doc.includes('prepared, not closed'),
  'closure proof named, AUD-16 not claimed closed');
ok(doc.includes('separate owner'),
  'candidate rules publish stays a separate owner decision');

console.log(`v3433-appcheck-prep: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
