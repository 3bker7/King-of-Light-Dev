// Noor Al-Shaab — Mega-audit Tier 6 (F4: OFFLINE DETERMINISM) harness.
// Runs the real game modules, no UI.
// Run: bun tests/offline-determinism-test.ts
//
// The audit's §3.8 gate FAILED on the pre-fix engine: the same seed
// simulated twice diverged, because the offline path ran on unseeded
// Math.random (save.ts threaded no rng into reconciliation, the
// monthly processor or the bourse). Tier 6 threads ONE seeded stream
// — derived from the save's own identity plus the away window —
// through every randomized decision the offline path can reach.
// This suite is the gate, now as a permanent test: same save + same
// elapsed => bit-for-bit the same restored save and the same report.
import { createFreshGameState, hydrateGameState } from '../repo/src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../repo/src/game/save';
import { createSeededRng, hashSeedString } from '../repo/src/game/rng';
import { totalWorldGold, totalWorldSilver } from '../repo/src/game/goldLedger';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const T0 = 777000;
const DAY_MS = 3600 * 1000; // one game day = one real hour

// ---------- The stream itself ----------
{
  const a = createSeededRng(1234);
  const b = createSeededRng(1234);
  let same = true;
  let inRange = true;
  for (let i = 0; i < 1000; i++) {
    const x = a();
    const y = b();
    if (x !== y) same = false;
    if (x < 0 || x >= 1) inRange = false;
  }
  check('F4: the same seed replays the same stream', same);
  check('F4: the stream stays inside [0, 1)', inRange);
  check(
    'F4: different seeds produce different streams',
    createSeededRng(1)() !== createSeededRng(2)()
  );
  check(
    'F4: the seed hash is stable for the same save identity',
    hashSeedString('123|45|2|10') === hashSeedString('123|45|2|10') &&
      hashSeedString('123|45|2|10') !== hashSeedString('123|45|2|11')
  );
}

// ---------- The gate: same save + same elapsed, twice ----------
function determinismRun(elapsedMs: number, label: string) {
  const state = createFreshGameState(T0);
  const saved = serializeGameState(state, T0);
  const now = T0 + elapsedMs;
  const r1 = simulateOfflineProgress(saved, now);
  const r2 = simulateOfflineProgress(saved, now);
  check(
    `F4: ${label} — the restored save is bit-for-bit identical`,
    JSON.stringify(r1.restored) === JSON.stringify(r2.restored)
  );
  check(
    `F4: ${label} — the away report is identical`,
    JSON.stringify(r1.awayReport) === JSON.stringify(r2.awayReport)
  );
  return r1;
}

{
  // 10 days: day rollovers + bourse, no month boundary.
  const r = determinismRun(10 * DAY_MS, 'a 10-day absence');
  const back = hydrateGameState(r.restored);
  check('F4: the 10-day absence really advanced the world', back.day === 11, `day=${back.day}`);
}
{
  // 65 days: two month boundaries — health, mortality, inheritance,
  // payroll, conversations and the bourse memory all replay.
  const r = determinismRun(65 * DAY_MS, 'a 65-day absence (2 months)');
  const back = hydrateGameState(r.restored);
  check(
    'F4: the 65-day absence crossed exactly two month boundaries',
    back.totalMonths === 2,
    `months=${back.totalMonths}`
  );
  check(
    // Gold-meter fix (B64 spec B): the replay crosses inheritance —
    // a settlement can pay an heir's remainder into his silver
    // purse, invisible to gold counters (the phantom -1). Value
    // conservation is asserted on the corrected SILVER meter.
    'F4: world value is conserved exactly across the deterministic replay (silver meter)',
    totalWorldSilver(back) === totalWorldSilver(createFreshGameState(T0)),
    `before=${totalWorldSilver(createFreshGameState(T0))} after=${totalWorldSilver(back)}`
  );
}
{
  // 200 days: beyond the 90-day offline cap — the cap path replays too.
  determinismRun(200 * DAY_MS, 'a 200-day absence (past the cap)');
}

// ---------- A different window is a different (still valid) world ----------
{
  const state = createFreshGameState(T0);
  const saved = serializeGameState(state, T0);
  const short = simulateOfflineProgress(saved, T0 + 10 * DAY_MS);
  const long = simulateOfflineProgress(saved, T0 + 65 * DAY_MS);
  check(
    'F4: different elapsed windows restore different days',
    hydrateGameState(short.restored).day !== hydrateGameState(long.restored).day
  );
}

// ---------- The live path is untouched by the stream ----------
{
  // Live play never builds the offline stream: a fresh game created
  // twice at the same instant keeps its classic genesis anchor.
  const s = createFreshGameState(T0);
  check(
    'F4: live genesis is unchanged (anchor satisfaction exactly 85)',
    s.satisfaction === 85 && s.gold === 1500,
    `sat=${s.satisfaction} gold=${s.gold}`
  );
}

console.log(`\n==== OFFLINE DETERMINISM (TIER 6) RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) {
  console.log('FAILURES:', failures.join(' | '));
  process.exit(1);
}
