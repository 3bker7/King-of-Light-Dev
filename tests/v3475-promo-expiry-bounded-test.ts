// V3.475 — temporary PRO/skin expiry bounded on re-entry.
// A temporary grant is capped at 3650 days when written
// (validateGrantReward daysOk), so no honest lapse instant sits
// more than 3650 days past the present. But cleanPromoInstant
// accepted any positive finite epoch: one forged record
// (promoProExpiresAt = 1e15, or a skin grant expiring in the
// year 33658) loaded as effectively permanent PRO/skin that no
// grant ever gave — the prayer-buff defect (V3.474) one field
// over. Same family at the source: sanitizeGrantReward floored
// proDays/skinDays with no cap, so a grant doc claiming
// 1e9 days applied an expiry millennia out. Law: an expiry
// beyond now + 3650 days is impossible honestly and is dropped
// (never clamped into a free decade, never upgraded to
// permanent); grant days clamp to the 3650 cap (never null,
// which spells permanent); honest expiries survive exact.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { isPromoProLive, sanitizeGrantReward } from '../src/game/adminConsole';
import { planElapsedTicks } from '../src/game/timeSpeed';
import { createSeededRng } from '../src/game/rng';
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

// Honest temporary PRO (7 days) and skin (30 days) survive exact.
const proExpiry = T + 7 * DAY;
const skinExpiry = T + 30 * DAY;
const honest: GameState = {
  ...sim,
  claimedGrantIds: ['grant-pro-1', 'grant-skin-1'],
  promoProExpiresAt: proExpiry,
  promoSkinGrants: [{ packageId: 'pharaonic', expiresAt: skinExpiry }],
};
const restored = hydrateGameState(serializeGameState(honest, T));
check('honest PRO expiry survives exact and live',
  restored.promoProExpiresAt === proExpiry && isPromoProLive(restored, T + DAY),
  String(restored.promoProExpiresAt));
check('honest skin expiry survives exact',
  JSON.stringify(restored.promoSkinGrants) ===
    JSON.stringify([{ packageId: 'pharaonic', expiresAt: skinExpiry }]),
  JSON.stringify(restored.promoSkinGrants));

// Max honest grant: claimed today for the full 3650 days.
const maxExpiry = T + 3650 * DAY;
const maxRestored = hydrateGameState(serializeGameState(
  { ...sim, promoProExpiresAt: maxExpiry }, T));
check('full-cap 3650-day expiry survives exact',
  maxRestored.promoProExpiresAt === maxExpiry, String(maxRestored.promoProExpiresAt));

// Forged far-future expiries grant nothing (unstamped legacy path).
const { integrity: _stamp, ...unstamped } = serializeGameState(honest, T);
const forged = hydrateGameState({
  ...unstamped,
  promoProExpiresAt: 1e15 as never,
  promoSkinGrants: [{ packageId: 'pharaonic', expiresAt: 1e15 }] as never,
});
check('forged far-future PRO expiry dropped, not live',
  forged.promoProExpiresAt === undefined && !isPromoProLive(forged, T),
  String(forged.promoProExpiresAt));
check('forged far-future skin expiry dropped, not permanent',
  (forged.promoSkinGrants ?? []).length === 0,
  JSON.stringify(forged.promoSkinGrants));

// One day past the cap is already impossible honestly.
const pastCap = hydrateGameState({
  ...unstamped, promoProExpiresAt: (T + 3651 * DAY) as never,
});
check('expiry past the 3650-day cap dropped',
  pastCap.promoProExpiresAt === undefined, String(pastCap.promoProExpiresAt));

// Source cap: grant days clamp to 3650, never null (= permanent).
const bigPro = sanitizeGrantReward({ kind: 'pro', proDays: 1e9 });
check('forged proDays clamp to cap, not permanent',
  bigPro?.proDays === 3650, String(bigPro?.proDays));
const bigSkin = sanitizeGrantReward({ kind: 'skin', packageId: 'pharaonic', skinDays: 99999 });
check('forged skinDays clamp to cap, not permanent',
  bigSkin?.skinDays === 3650, String(bigSkin?.skinDays));
const honestDays = sanitizeGrantReward({ kind: 'pro', proDays: 7 });
check('honest proDays unchanged', honestDays?.proDays === 7, String(honestDays?.proDays));
const permPro = sanitizeGrantReward({ kind: 'pro', proDays: null });
check('explicit permanent stays permanent', permPro?.proDays === null, String(permPro?.proDays));

// Tick driver drift (Instinct live V3.474): forest counter fell
// ~0.40/s labelled seconds and the kingdom clock advanced 192
// game-seconds (8 ticks) in 14.7 real seconds — setInterval fired
// late under load and each firing dispatched exactly one tick, so
// the world ran at ~0.54x while every ETA promised real seconds.
// Law: the driver plans from ELAPSED wall time with a sub-second
// carry, catching up whole missed seconds (bounded burst), so
// 1x means one tick per real second even when intervals slip.
check('one elapsed second at 1x = one tick',
  planElapsedTicks(1, 1000, 0).ticks === 1);
check('slipped interval 2.5s at 1x catches up 2 ticks, carries 500ms',
  planElapsedTicks(1, 2500, 0).ticks === 2 &&
  planElapsedTicks(1, 2500, 0).carryMs === 500);
check('carry completes the next second',
  planElapsedTicks(1, 500, 500).ticks === 1 &&
  planElapsedTicks(1, 500, 500).carryMs === 0);
check('speed multiplies elapsed seconds',
  planElapsedTicks(2, 2500, 0).ticks === 4);
check('pause dispatches none and banks no catch-up',
  planElapsedTicks(0, 60000, 0).ticks === 0 &&
  planElapsedTicks(0, 60000, 0).carryMs === 0);
check('long stall burst is bounded, excess dropped not banked',
  planElapsedTicks(1, 3600000, 0).ticks === 10 &&
  planElapsedTicks(1, 3600000, 0).carryMs === 0);
check('junk elapsed invents no ticks',
  planElapsedTicks(1, Number.NaN, 0).ticks === 0 &&
  planElapsedTicks(1, -5000, 0).ticks === 0);

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
