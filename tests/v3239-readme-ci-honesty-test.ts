// V3.242 documentation honesty: README must not claim CI that is
// not published. ChatGPT found README describing
// .github/workflows/ci.yml while no .github exists on main at all
// (verified against the head tree). Until a workflow is tracked in
// the repo, README must say CI is not published yet and tests are
// a local gate. If a workflow ever lands, this test forces the
// README to be updated in the same push.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped (${GAME_VERSION})`);

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

// Is a workflow actually tracked in this checkout? An untracked
// local file is not published CI and must not count.
let trackedWorkflow = '';
try {
  trackedWorkflow = execFileSync(
    'git', ['ls-files', '.github/workflows/ci.yml'],
    { cwd: new URL('..', import.meta.url), encoding: 'utf8' },
  ).trim();
} catch { trackedWorkflow = ''; }

if (!trackedWorkflow) {
  ok(readme.includes('not published yet'),
    'README says CI is not published yet');
  ok(readme.includes('no CI runs on push/PR'),
    'README says no CI runs on push/PR');
  ok(readme.includes('local gate'),
    'README calls the suite a local gate');
  ok(!readme.includes('(CI gate)'),
    'README does not call npm test a CI gate');
  ok(!/ci\.yml` — CI:/.test(readme),
    'README does not describe a ci.yml that does not exist');
  ok(!readme.includes('A red CI run blocks'),
    'README does not claim a red CI run blocks anything yet');
} else {
  ok(!readme.includes('not published yet'),
    'workflow tracked: README no longer says CI unpublished');
}

console.log(`v3239-readme-ci-honesty: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
