// V3.457 — recorded-grant bookkeeping and hotel guests must
// survive a reload. claimedGrantIds / promoPro* / promoSkinGrants /
// hotelGuests lived in GameState but were never serialized, so a
// claimed PRO grant vanished on re-entry (the V3.281 diamond
// defect, one field over), the replay guard forgot every grant id,
// and the hotel panel emptied. Law: persist them (absent while
// empty, flag law), sanitize at hydrate, never invent.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { isPromoProLive } from '../src/game/adminConsole';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 17, 12);
const fresh = createFreshGameState(T, 11, createSeededRng(11));

// Untouched kingdom: fields stay absent from the save (flag law).
const cleanSave = serializeGameState(fresh, T) as unknown as Record<string, unknown>;
check('empty grant bookkeeping absent from save',
  !('claimedGrantIds' in cleanSave) && !('promoProExpiresAt' in cleanSave) &&
  !('promoProPermanent' in cleanSave) && !('promoSkinGrants' in cleanSave) &&
  !('hotelGuests' in cleanSave));

// A kingdom that claimed grants and hosted hotel guests.
const proExpiry = T + 7 * 86400000;
const withGrants: GameState = {
  ...fresh,
  claimedGrantIds: ['grant-pro-1', 'grant-skin-1'],
  promoProExpiresAt: proExpiry,
  promoProRevokedAppliedAt: T - 86400000,
  promoSkinGrants: [{ packageId: 'pharaonic', expiresAt: null }],
  hotelGuests: [{ citizenId: 3, cubeId: 40, slot: 1, month: 2, paidSilver: 25 }],
};
const saved = serializeGameState(withGrants, T);
const restored = hydrateGameState(saved);
check('claimed grant ids survive reload',
  JSON.stringify(restored.claimedGrantIds) === JSON.stringify(['grant-pro-1', 'grant-skin-1']),
  JSON.stringify(restored.claimedGrantIds));
check('promo PRO expiry survives reload and stays live',
  restored.promoProExpiresAt === proExpiry && isPromoProLive(restored, T + 86400000));
check('revocation watermark survives reload',
  restored.promoProRevokedAppliedAt === T - 86400000);
check('skin grants survive reload',
  JSON.stringify(restored.promoSkinGrants) ===
    JSON.stringify([{ packageId: 'pharaonic', expiresAt: null }]),
  JSON.stringify(restored.promoSkinGrants));
check('hotel guests survive reload',
  JSON.stringify(restored.hotelGuests) === JSON.stringify(withGrants.hotelGuests),
  JSON.stringify(restored.hotelGuests));

// Permanent PRO survives as its own flag, never as null expiry.
const permanent = hydrateGameState(serializeGameState(
  { ...fresh, claimedGrantIds: ['g-perm'], promoProPermanent: true }, T));
check('permanent PRO survives reload',
  permanent.promoProPermanent === true && isPromoProLive(permanent, T + 365 * 86400000));

// Forged save values are cleaned, not trusted. (Integrity stamp
// removed: a stamped-but-edited save is quarantined whole by
// hydrate; the sanitizers guard the unstamped legacy path.)
const { integrity: _stamp, ...unstamped } = saved;
const forged = hydrateGameState({
  ...unstamped,
  claimedGrantIds: ['ok-id', 42, '', 'ok-id'] as never,
  promoProExpiresAt: 'forever' as never,
  promoProPermanent: 'yes' as never,
  promoSkinGrants: [
    { packageId: 'not-a-package', expiresAt: null },
    { packageId: 'pharaonic', expiresAt: 'soon' },
  ] as never,
  hotelGuests: [
    { citizenId: -1, cubeId: 40, slot: 1, month: 2, paidSilver: 25 },
    { citizenId: 5, cubeId: 41, slot: 0, month: 2, paidSilver: -9 },
    'junk',
  ] as never,
});
check('forged grant ids deduped to clean strings',
  JSON.stringify(forged.claimedGrantIds) === JSON.stringify(['ok-id']),
  JSON.stringify(forged.claimedGrantIds));
check('forged PRO values grant nothing',
  !isPromoProLive(forged, T) && forged.promoProPermanent !== true);
check('forged skin grants dropped or cleaned',
  (forged.promoSkinGrants ?? []).every((g) => g.packageId === 'pharaonic' &&
    (g.expiresAt === null || typeof g.expiresAt === 'number')),
  JSON.stringify(forged.promoSkinGrants));
check('forged hotel guests dropped or cleaned',
  (forged.hotelGuests ?? []).every((g) => g.citizenId >= 0 && g.paidSilver >= 0),
  JSON.stringify(forged.hotelGuests));

// Instinct live V3.456: bourse panel read «129392 فضة مع بعض» —
// gold 1293 and silver 92 converted to one bare silver total that
// reads as two glued numbers. Law: purses read split, like the
// panel top («1689 ذهب و9 فضة»), never a bare six-digit silver.
const { boursePriceDealSourceView } = await import('../src/game/bourseView');
const bourse = boursePriceDealSourceView({
  ...fresh, gold: 1293, treasurySilver: 92,
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 1689, silver: 9 },
});
const bourseText = bourse.linesAr.join('\n');
check('bourse treasury purse reads split gold/silver',
  bourseText.includes('1293 ذهب و92 فضة'), bourseText);
check('bourse palace purse reads split gold/silver',
  bourseText.includes('1689 ذهب و9 فضة'), bourseText);
check('no bare glued silver total on bourse face',
  !bourseText.includes('129392') && !bourseText.includes('168909'), bourseText);

let sim: GameState = restored;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
