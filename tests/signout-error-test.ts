// Sign-out error surfacing — fast-fixes-entry remainder (fe13a97 finding 2).
// Run: bun tests/signout-error-test.ts   (from the worktree root)
//
// A rejected sign-out from Settings must never fail silently: the handler
// catches, maps through playerAuthErrorAr (plain Arabic, never raw
// Firebase text), and renders the error in the account section; the
// finally still re-enables the button. Source-scan pins (same style as
// entry-watchdog / signin-resilience wiring checks).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const modals = readFileSync(join(root, 'src/components/Modals.tsx'), 'utf8');

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
  if (cond) pass += 1;
  else fail += 1;
};

check(
  'playerAuthErrorAr imported from worldAuth',
  /import \{[^}]*playerAuthErrorAr[^}]*\} from '\.\.\/net\/worldAuth'/.test(modals),
);
check(
  'signOutError state declared',
  modals.includes('const [signOutError, setSignOutError] = useState<string | null>(null);'),
);
const handler = modals.slice(
  modals.indexOf('const handleSignOutClick'),
  modals.indexOf('const handleSignOutClick') + 700,
);
check('handler clears prior error before attempt', handler.includes('setSignOutError(null);'));
check('handler catches a rejected sign-out', handler.includes('} catch (err) {'));
check(
  'catch maps to plain Arabic via playerAuthErrorAr',
  handler.includes("setSignOutError(playerAuthErrorAr(err, 'تعذر تسجيل الخروج'));"),
);
check(
  'finally still re-enables the button',
  handler.includes('} finally {') && handler.includes('setSigningOut(false);'),
);
check(
  'success still sets justSignedOut',
  handler.includes('setJustSignedOut(true);'),
);
check(
  'error rendered in the account section',
  modals.includes('{signOutError && (') && modals.includes('{signOutError}'),
);
check(
  'no raw error text rendered',
  !modals.includes('{String(err)}') && !modals.includes('err.message'),
);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
