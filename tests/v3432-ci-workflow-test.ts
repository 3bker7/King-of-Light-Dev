// V3.432 CI (AUD-05): workflow must prove clean checkout, stay
// read-only and secret-free, and README must describe it honestly
// (published workflow, local gate authoritative until a green run
// is seen). One-minute simulation: the same commands CI runs are
// exercised by the slice gate (npm test subset + build) before push.
import { existsSync, readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped (${GAME_VERSION})`);

const wfUrl = new URL('../docs/ci/ci.yml', import.meta.url);
ok(existsSync(wfUrl), 'prepared ci.yml exists in docs/ci');
const wf = existsSync(wfUrl) ? readFileSync(wfUrl, 'utf8') : '';

ok(/on:\s*\n\s+push:/.test(wf) && wf.includes('pull_request'),
  'runs on push to main and on PR');
ok(wf.includes('permissions:') && wf.includes('contents: read'),
  'read-only token permissions');
ok(!wf.includes('secrets.') && !/write-all|contents: write/.test(wf),
  'no secrets, no write permission');
ok(wf.includes('npm ci'), 'frozen install from lockfile');
ok(wf.includes('npm test'), 'curated suite runs');
ok(wf.includes('npm run build'), 'production build with gates runs');
ok(wf.includes('check:release'), 'release gate dry check runs');
ok(/node-version: 24/.test(wf), 'node 24 matches engines <25');
ok(wf.includes('timeout-minutes:'), 'bounded runtime, no hanging job');

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
ok(readme.includes('not published yet'),
  'README honestly says CI not published yet');
ok(readme.includes('docs/ci/ci.yml'),
  'README names the prepared workflow');
ok(readme.includes('local gate'),
  'README keeps local gate authoritative until green run seen');

console.log(`v3432-ci-workflow: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
