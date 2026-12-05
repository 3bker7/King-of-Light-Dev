// RED-04 — CLOCK / OFFLINE: extreme elapsed, negative elapsed, rollback, totalMonths forgery through offline path.
// Run: bun tests/audit/red-04-clock-offline.ts
import { createFreshGameState, hydrateGameState } from '../../repo/src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../../repo/src/game/save';
import { advanceClock, sanitizeClockOnHydrate, CLOCK_CONSTANTS } from '../../repo/src/game/clock';
import { MAX_OFFLINE_SECONDS } from '../../repo/src/game/constants';
import { totalWorldGold } from '../../repo/src/game/goldLedger';

const NOW = 1_700_000_000_000;
console.log(`MAX_OFFLINE_SECONDS (constants.ts)=${MAX_OFFLINE_SECONDS} (= ${MAX_OFFLINE_SECONDS / 3600} real hours = ${MAX_OFFLINE_SECONDS / 3600} game days at 1h/day)`);
console.log(`CLOCK MAX_OFFLINE_REAL_SECONDS=${CLOCK_CONSTANTS.MAX_OFFLINE_REAL_SECONDS} MAX_OFFLINE_GAME_DAYS=${CLOCK_CONSTANTS.MAX_OFFLINE_GAME_DAYS}`);

const fresh = createFreshGameState(NOW);
const saved = serializeGameState(fresh, NOW);
console.log(`baseline: day=${saved.day} totalMonths=${saved.totalMonths} gold=${saved.gold} world=${totalWorldGold(fresh as any)} pop=${saved.population}`);

function offline(name: string, savedAt: number, now: number, mutate?: (s: any) => void) {
  const s: any = JSON.parse(JSON.stringify(saved));
  s.lastSavedAt = savedAt;
  if (mutate) mutate(s);
  const t = Date.now();
  try {
    const { restored, awayReport } = simulateOfflineProgress(s, now);
    const h: any = hydrateGameState(restored as any);
    console.log(`${name}: simMs=${Date.now() - t} day ${saved.day}->${restored.day} totalMonths=${restored.totalMonths} pop=${restored.population} gold=${restored.gold} world=${totalWorldGold(h as any)} capped=${awayReport?.wasCapped} daysElapsed=${awayReport?.daysElapsed} monthsRun<=3 by design`);
    return restored;
  } catch (e) { console.log(`${name}: THREW ${String(e).slice(0, 200)}`); }
}

// 4a. 10 YEARS offline
offline('4a 10 years offline', NOW, NOW + 10 * 365 * 24 * 3600 * 1000);
// 4b. exactly at cap / 1s beyond cap
offline('4b cap exactly (324000s)', NOW, NOW + MAX_OFFLINE_SECONDS * 1000);
offline('4b2 cap+1s', NOW, NOW + (MAX_OFFLINE_SECONDS + 1) * 1000);
// 4c. negative elapsed: lastSavedAt in the FUTURE (clock rollback / forged future save)
offline('4c lastSavedAt = now + 1 year (future save)', NOW + 365 * 24 * 3600 * 1000, NOW);
offline('4c2 lastSavedAt = now + 1 hour', NOW + 3600 * 1000, NOW);
// 4d. lastSavedAt = 0 (epoch) / negative
offline('4d lastSavedAt=0', 0, NOW);
offline('4d2 lastSavedAt=-1e12', -1e12, NOW);
// 4e. forged totalMonths huge through offline path (monthsToRun derivation)
offline('4e totalMonths=1e9 in save, 40 days offline', NOW, NOW + 40 * 3600 * 1000, (s) => { s.totalMonths = 1e9; s.day = 30000001; });
offline('4e2 totalMonths=0 but day=30000001', NOW, NOW + 40 * 3600 * 1000, (s) => { s.totalMonths = 0; s.day = 30000001; });
// 4f. advanceClock direct abuse
for (const secs of [-100, NaN, Infinity, 1e12, 0]) {
  const r = advanceClock({ secondsOfDay: 28800, totalGameSeconds: 0 }, secs as any);
  console.log(`4f advanceClock(${secs}) -> daysWrapped=${r.daysWrapped} totalGameSeconds=${r.clock.totalGameSeconds} secondsOfDay=${r.clock.secondsOfDay}`);
}
// 4g. sanitizeClockOnHydrate forged values
for (const raw of [{ secondsOfDay: -500, totalGameSeconds: -1e9 }, { secondsOfDay: 1e12, totalGameSeconds: 1e15 }, { secondsOfDay: NaN, totalGameSeconds: Infinity }, null, 'x']) {
  console.log(`4g sanitizeClock(${JSON.stringify(raw)}) -> ${JSON.stringify(sanitizeClockOnHydrate(raw as any))}`);
}
// 4h. repeated offline calls: save the restored state and go offline AGAIN — does the cap apply per-call only (cap evasion by relogin loop)?
{
  let cur: any = JSON.parse(JSON.stringify(saved));
  let totalDays = 0; let totalMonths = 0;
  for (let i = 0; i < 12; i++) {
    cur.lastSavedAt = NOW + i * 100 * 24 * 3600 * 1000;
    const { restored } = simulateOfflineProgress(cur, NOW + (i + 1) * 100 * 24 * 3600 * 1000);
    totalDays = restored.day; totalMonths = restored.totalMonths;
    cur = JSON.parse(JSON.stringify(restored));
  }
  console.log(`4h 12x relogin loop, 100 days apart each: final day=${totalDays} totalMonths=${totalMonths} (each call capped at 90d/3mo, loop total = sum of caps — cap is per-session, chainable)`);
}
console.log('\nRED-04 DONE');
