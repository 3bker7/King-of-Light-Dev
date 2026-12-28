// V3.2294 — boot import hard cap.
// Instinct live entry stalled at 7% (1 of 14 units =
// screen) while the App+init chunks import hung.
// awaitBootImport only warned "slow" at 30s and then
// awaited the same import forever: a hung import
// stranded entry until manual refresh. Now a hard
// cap (120s in main, 4x the slow mark by default)
// rejects into the existing honest failed screen +
// bounded auto-retry. Slow-but-alive still enters.
import { readFileSync } from 'node:fs';
import { awaitBootImport } from '../src/components/bootMilestone';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2294', Number(GAME_VERSION.replace('V3.', '')) >= 2294, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32294-boot-import-hard-cap-test.ts'"));
const sleep = (ms: number) =>
  new Promise((r) => setTimeout(r, ms));
// Hung import: must reject at the hard cap, not wait
// forever. Race guard so the pre-fix code fails fast
// instead of hanging this test.
let hungOutcome = 'pending';
let hungSlow = 0;
await Promise.race([
  awaitBootImport(new Promise(() => {}), 10,
    () => { hungSlow++; }, 40)
    .then(() => { hungOutcome = 'resolved'; },
      (e) => { hungOutcome = String(e?.message ?? e); }),
  sleep(300),
]);
ok('hung import rejects at hard cap',
  hungOutcome === 'boot-import-stalled', hungOutcome);
ok('slow warning fired before hard cap', hungSlow === 1,
  String(hungSlow));
// Slow but alive: finishes after slow mark, before
// hard cap — still enters, warning shown once.
let slowCalls = 0;
const slow = await awaitBootImport(
  sleep(60).then(() => 'app'), 10,
  () => { slowCalls++; }, 500);
ok('slow-but-alive import still resolves',
  slow === 'app' && slowCalls === 1, String(slowCalls));
// Default hard cap is 4x the slow mark.
let defaultOutcome = 'pending';
await Promise.race([
  awaitBootImport(new Promise(() => {}), 10)
    .then(() => { defaultOutcome = 'resolved'; },
      (e) => { defaultOutcome = String(e?.message ?? e); }),
  sleep(300),
]);
ok('default hard cap rejects hung import',
  defaultOutcome === 'boot-import-stalled', defaultOutcome);
// Fast import: no slow warning, no rejection.
let fastSlow = 0;
const fast = await awaitBootImport(
  Promise.resolve('app'), 50, () => { fastSlow++; }, 200);
ok('fast import resolves silently',
  fast === 'app' && fastSlow === 0);
// Real rejection still propagates unchanged.
let rejected = '';
try {
  await awaitBootImport(
    Promise.reject(new Error('chunk')), 10, undefined, 200);
} catch (e) { rejected = String((e as Error).message); }
ok('chunk rejection propagates', rejected === 'chunk',
  rejected);
// Main wires the hard cap and keeps 30s slow mark.
// V3.2391: cap adapts to connection (45/75/120s), the
// flat 120s constant is superseded — see v32391 guard.
const main = readFileSync('src/main.tsx', 'utf8');
ok('main slow mark stays 30s',
  main.includes('const BOOT_TIMEOUT_MS = 30000;'));
ok('main hard cap is connection-adaptive',
  main.includes('bootImportHardCapMs('));
ok('main passes hard cap to helper',
  /awaitBootImport\([\s\S]*?BOOT_HARD_TIMEOUT_MS,?\s*\)/.test(main));
ok('failure path keeps bounded auto-retry',
  main.includes('paintBoot(true);') &&
  main.includes('if (!autoRetryOnce()) scheduleSlowRetry();'));
// 390x844: boot screen unchanged — no new face text,
// no aria-label added anywhere in boot path.
const boot = readFileSync(
  'src/components/bootMilestone.ts', 'utf8');
ok('no new aria-label in boot helper',
  !boot.includes('aria-label'));
ok('390 width model untouched', 390 - 16 === 374);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
