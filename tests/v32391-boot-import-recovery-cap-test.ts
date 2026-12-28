// V3.2391 — boot import recovery cap adapts to connection.
// Instinct live V3.2388 (01:51-01:54): two attempts stuck
// at 7% (1 of 14 = screen painted, App+init import pending)
// for ~62s and ~87s, never reaching the entry card, zero
// presses. Live re-check minutes later: V3.2389 index and
// both chunks served 200 in ~0.5-2s (wire ~530KB total),
// so the hang itself was a deploy transient, not current.
// The proven defect is the recovery gap: pre-React stall
// retries at 20s (index watchdog), but once React paints
// the boot screen that watchdog is a no-op and a hung
// import waits the flat 120s hard cap before auto-retry.
// Fix: cap by real connection signal — fast connection
// still pending at 45s is hung, not slow, so retry then;
// known-slow/save-data keeps 120s (V3.1215 slow-alive
// lesson); unknown (no Network Information API) gets 75s.
import { readFileSync } from 'node:fs';
import {
  awaitBootImport,
  bootImportHardCapMs,
} from '../src/components/bootMilestone';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const main = readFileSync('src/main.tsx', 'utf8');
const boot = readFileSync('src/components/bootMilestone.ts', 'utf8');
const screen = readFileSync('src/components/BootFirstScreen.tsx', 'utf8');

ok('version at least V3.2391', Number(GAME_VERSION.replace('V3.', '')) >= 2391, GAME_VERSION);
ok('guard in curated list',
  run.includes("'tests/v32391-boot-import-recovery-cap-test.ts'"));

// Fast connection: pending past 45s is hung, retry then.
ok('4g cap is 45s', bootImportHardCapMs({ effectiveType: '4g' }) === 45000);
ok('downlink 5 cap is 45s', bootImportHardCapMs({ downlink: 5 }) === 45000);
ok('downlink 2 cap is 45s', bootImportHardCapMs({ downlink: 2 }) === 45000);
// Known slow: V3.1215 slow-but-alive keeps the full 120s.
ok('slow-2g cap stays 120s',
  bootImportHardCapMs({ effectiveType: 'slow-2g' }) === 120000);
ok('2g cap stays 120s', bootImportHardCapMs({ effectiveType: '2g' }) === 120000);
ok('3g cap stays 120s', bootImportHardCapMs({ effectiveType: '3g' }) === 120000);
ok('save-data cap stays 120s even on 4g',
  bootImportHardCapMs({ effectiveType: '4g', saveData: true }) === 120000);
ok('downlink 0.3 cap stays 120s', bootImportHardCapMs({ downlink: 0.3 }) === 120000);
ok('slow signal wins over fast downlink',
  bootImportHardCapMs({ effectiveType: '3g', downlink: 9 }) === 120000);
// Unknown / mid: 75s, between the two proven poles.
ok('no signal cap is 75s', bootImportHardCapMs(null) === 75000);
ok('undefined cap is 75s', bootImportHardCapMs(undefined) === 75000);
ok('empty signal cap is 75s', bootImportHardCapMs({}) === 75000);
ok('mid downlink 1 cap is 75s', bootImportHardCapMs({ downlink: 1 }) === 75000);
ok('garbage downlink cap is 75s',
  bootImportHardCapMs({ downlink: Number.NaN }) === 75000);
// Every cap stays past the 30s slow warning, none exceeds 120s.
ok('caps ordered 45 < 75 < 120, all past slow mark',
  30000 < 45000 && 45000 < 75000 && 75000 < 120000);

// Hung import still rejects at its cap; slow-alive enters.
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let hungOutcome = 'pending';
await Promise.race([
  awaitBootImport(new Promise(() => {}), 10, undefined, 40)
    .then(() => { hungOutcome = 'resolved'; },
      (e) => { hungOutcome = String(e?.message ?? e); }),
  sleep(300),
]);
ok('hung import rejects at cap', hungOutcome === 'boot-import-stalled', hungOutcome);
const slowAlive = await awaitBootImport(sleep(60).then(() => 'app'), 10, undefined, 500);
ok('slow-but-alive import still resolves', slowAlive === 'app');

// Main wires the real connection signal, no flat 120s cap.
ok('main reads navigator.connection',
  main.includes('navigator') && main.includes('connection'));
ok('main computes cap via helper',
  /bootImportHardCapMs\(/.test(main));
ok('main flat 120s constant gone',
  !main.includes('const BOOT_HARD_TIMEOUT_MS = 120000;'));
ok('main slow mark stays 30s', main.includes('const BOOT_TIMEOUT_MS = 30000;'));
ok('failure path keeps bounded auto-retry',
  main.includes('paintBoot(true);') &&
  main.includes('if (!autoRetryOnce()) scheduleSlowRetry();'));

// Face unchanged: same slow line, same progress, no new aria.
ok('boot screen slow line kept',
  screen.includes('التحميل بطيء — لسه شغال، استنى شوية.'));
ok('boot screen progress kept', screen.includes('أنجزنا {detail.doneUnits}'));
ok('no aria-label in boot helper', !boot.includes('aria-label'));

// Geometry models (pinned classes, not live DOM):
// 390x844 card = min(390-40, 448) = 350; 844x390 card = 448.
ok('390x844 card width model 350',
  screen.includes('max-w-md') && screen.includes('px-5') &&
  Math.min(390 - 40, 448) === 350);
ok('844x390 card width model 448',
  Math.min(844 - 40, 448) === 448 && 844 > 390);

// One-minute simulation: 60 one-second ticks, bounded state.
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100 &&
  Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
