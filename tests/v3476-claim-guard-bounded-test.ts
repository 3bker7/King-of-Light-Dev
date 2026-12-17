// V3.476 — market/embassy claim replay guards bounded on re-entry.
// lastMarketClaimAt / lastEmbassyPaymentAt are the monotonic replay
// guards for cloud collections: a claim whose claimUpdatedAt is not
// strictly newer is refused. Both honest writers stamp Date.now()
// (worldMarket/worldEmbassies collect paths), so no honest guard sits
// in the future. But hydrate accepted any finite number: one forged
// record (1e15) loaded as a guard no real claim can ever beat, so
// every later market/embassy collection was refused forever with no
// recovery — the prayer-buff (V3.474) / promo-expiry (V3.475) defect
// one field over, this time locking money OUT instead of granting a
// buff. Law: a guard instant beyond now + a small clock-skew window
// is impossible honestly and is dropped (the server transaction
// already zeroed the pending amount, so dropping a forged guard
// mints nothing); honest guards survive exact and still refuse
// replays; a forged future claimUpdatedAt in the reducer is refused
// instead of poisoning the guard.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { advanceProductionTick, cyclePaceForSlot } from '../src/game/production';
import { THEMES } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const DAY = 86400000;
const T = Date.now();
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
console.log('simulation population', sim.citizens.length, 'satisfaction', sim.satisfaction);
check('simulation ran', sim.citizens.length > 0);

// Honest guards (stamped an hour ago) survive exact.
const honestAt = T - 3600000;
const honest: GameState = {
  ...sim, lastMarketClaimAt: honestAt, lastEmbassyPaymentAt: honestAt,
};
const restored = hydrateGameState(serializeGameState(honest, T));
check('honest market guard survives exact',
  restored.lastMarketClaimAt === honestAt, String(restored.lastMarketClaimAt));
check('honest embassy guard survives exact',
  restored.lastEmbassyPaymentAt === honestAt, String(restored.lastEmbassyPaymentAt));

// Honest guard still refuses a replay at the same instant.
const replay = gameReducer(restored, {
  type: 'COLLECT_EMBASSY_PAYMENTS', collectedGold: 5, claimUpdatedAt: honestAt,
} as never);
check('honest guard still refuses replay', replay.gold === restored.gold,
  `${restored.gold} -> ${replay.gold}`);

// Forged far-future guards are dropped, not kept as a permanent lock.
const { integrity: _stamp, ...unstamped } = serializeGameState(honest, T);
const forged = hydrateGameState({
  ...unstamped,
  lastMarketClaimAt: 1e15 as never,
  lastEmbassyPaymentAt: 1e15 as never,
});
check('forged far-future market guard dropped',
  forged.lastMarketClaimAt === undefined, String(forged.lastMarketClaimAt));
check('forged far-future embassy guard dropped',
  forged.lastEmbassyPaymentAt === undefined, String(forged.lastEmbassyPaymentAt));

// After the forged guard is dropped, a real collection lands again.
const collected = gameReducer(forged, {
  type: 'COLLECT_EMBASSY_PAYMENTS', collectedGold: 5, claimUpdatedAt: T,
} as never);
check('real embassy collection lands after forged guard dropped',
  collected.gold === forged.gold + 5 && collected.lastEmbassyPaymentAt === T,
  `${forged.gold} -> ${collected.gold}`);
const marketCollected = gameReducer(forged, {
  type: 'COLLECT_MARKET_CLAIMS', collectedSilver: 50, claimUpdatedAt: T,
} as never);
check('real market collection lands after forged guard dropped',
  marketCollected.lastMarketClaimAt === T &&
  (marketCollected.treasurySilver ?? 0) !== (forged.treasurySilver ?? 0) ||
  marketCollected.gold !== forged.gold,
  `${forged.gold}/${forged.treasurySilver} -> ${marketCollected.gold}/${marketCollected.treasurySilver}`);

// Negative / junk guards invent no lock and no value.
const junk = hydrateGameState({
  ...unstamped,
  lastMarketClaimAt: -5 as never,
  lastEmbassyPaymentAt: 'tomorrow' as never,
});
check('negative market guard dropped', junk.lastMarketClaimAt === undefined,
  String(junk.lastMarketClaimAt));
check('string embassy guard dropped', junk.lastEmbassyPaymentAt === undefined,
  String(junk.lastEmbassyPaymentAt));

// A forged future claimUpdatedAt must not poison the guard in-reducer.
const poison = gameReducer(restored, {
  type: 'COLLECT_EMBASSY_PAYMENTS', collectedGold: 5, claimUpdatedAt: 1e15,
} as never);
check('forged future claim refused, guard unpoisoned',
  poison.gold === restored.gold && poison.lastEmbassyPaymentAt === honestAt,
  `${poison.gold} ${poison.lastEmbassyPaymentAt}`);
const poisonMarket = gameReducer(restored, {
  type: 'COLLECT_MARKET_CLAIMS', collectedSilver: 50, claimUpdatedAt: 1e15,
} as never);
check('forged future market claim refused, guard unpoisoned',
  poisonMarket.lastMarketClaimAt === honestAt &&
  poisonMarket.gold === restored.gold,
  `${poisonMarket.gold} ${poisonMarket.lastMarketClaimAt}`);

// Small honest clock skew (device clock a day ahead) still survives.
const skewed = hydrateGameState({
  ...unstamped, lastEmbassyPaymentAt: (T + DAY) as never,
});
check('one-day clock skew guard survives',
  skewed.lastEmbassyPaymentAt === T + DAY, String(skewed.lastEmbassyPaymentAt));

// Forest ETA remaining gap (Instinct live V3.475: ~0.82/s while the
// kingdom clock ran 23.99x): at constant pace inputs the panel ETA
// falls EXACTLY one per tick — pace function and tick delta are the
// same product. Pace inputs themselves move only at day wrap
// (needHistory7 append) and month boundary (skill/illness/jobs), and
// the cycle freezes while operating conditions fail (e.g. wood
// storage full), so a window crossing those honestly averages below
// 1; there is no remaining pace/tick mismatch to fix.
{
  const fc = sim.cubes.find((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId)!;
  let cubes = sim.cubes.map((c) => c.id === fc.id
    ? { ...c, themeId: 'forest' as const, progress: 10 } : c);
  const citizens = sim.citizens.map((c, i) => i === 0
    ? { ...c, jobCubeId: fc.id, jobSlot: 0 as never, jobThemeId: 'forest' as const,
        needHistory7: [40, 40, 40, 40, 40, 40, 40] }
    : { ...c, jobCubeId: null });
  let warehouse = { ...sim.warehouse };
  const cycle = THEMES.forest.cycleSeconds!;
  let prevEta: number | null = null;
  const drops: number[] = [];
  for (let i = 0; i < 120; i++) {
    const cube = cubes.find((c) => c.id === fc.id)!;
    const pace = cyclePaceForSlot({
      cubes, citizens, totalMonths: 2, kingdomPath: sim.kingdomPath,
      cubeId: fc.id, slot: 0,
    });
    const eta = Math.max(0, cycle - cube.progress) / pace;
    if (prevEta !== null && cube.progress > 10) drops.push(prevEta - eta);
    prevEta = eta;
    const r = advanceProductionTick(
      cubes, warehouse, sim.gold, 1000, citizens, {}, 0, 2, sim.kingdomPath);
    cubes = r.cubes; warehouse = r.warehouse;
  }
  const avgDrop = drops.reduce((a, b) => a + b, 0) / Math.max(1, drops.length);
  check('forest ETA falls exactly 1 per tick at constant pace',
    drops.length > 100 && Math.abs(avgDrop - 1) < 1e-9, String(avgDrop));
}

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
