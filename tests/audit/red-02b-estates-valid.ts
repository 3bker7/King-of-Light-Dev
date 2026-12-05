// RED-02b — estates with a VALID forged eternal record (correct field names/causes this time).
// Run: bun tests/audit/red-02b-estates-valid.ts
import { createFreshGameState, hydrateGameState } from '../../repo/src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../../repo/src/game/save';
import type { PersistedSaveData } from '../../repo/src/game/types';

const NOW = 1_700_000_000_000;
const fresh = createFreshGameState(NOW);
const base = serializeGameState(fresh, NOW);
const s: any = JSON.parse(JSON.stringify(base));
const heirId = s.citizens[0].id;
s.eternalRecord = [{
  citizenId: 424242, name: 'Forged Dead', gender: 'm', birthMonth: 0, deathMonth: 0,
  ageAtDeath: 60, cause: 'old_age', lastJobThemeId: null, homeCubeId: null,
  spouseId: null, parentIds: [], childrenCount: 0, monthsWorked: 0,
  estateAmount: 1_000_000_000, wasMarried: false, estateOutfits: [],
}];
const estate: any = {
  citizenId: 424242, name: 'Forged Dead', deathMonth: 0, settledMonth: 0,
  goldFromWealth: 1_000_000_000, trustFoldedGold: 0, liquidationGold: 0, goldTotal: 1_000_000_000,
  primaryHeirId: heirId, custodianId: null,
  shares: [{ heirId, relationAr: 'وارث', weight: 1, gold: 1_000_000_000, inTrust: false, cubeIds: [0, 1, 2], outfitCount: 0 }],
  toPalace: 0, outfitsDonated: 0, homeCubeId: null,
};
s.estates = [estate, { ...estate, settledMonth: 7 }, { ...estate, goldTotal: 5 }];
s.cemetery = { graves: [{ citizenId: 424242, cubeId: 0, slot: 0, buriedMonth: 0, visits: 999999, lastVisitMonth: 0 }] };
const h: any = hydrateGameState(s as PersistedSaveData);
console.log(`valid forged eternal -> eternal=${h.eternalRecord.length} estateAmount=${h.eternalRecord[0]?.estateAmount}`);
console.log(`3 estate records same citizenId -> surviving=${h.estates.length} goldTotal=${h.estates[0]?.goldTotal} shareGold=${h.estates[0]?.shares[0]?.gold} shareCubes=${JSON.stringify(h.estates[0]?.shares[0]?.cubeIds)}`);
console.log(`grave visits=999999 -> ${h.cemetery.graves[0]?.visits}`);
const heirW0 = h.citizens.find((c: any) => c.id === heirId)?.wealth;
console.log(`heir wealth at hydrate=${heirW0} palace=${h.palaceOfPeople.gold} treasury=${h.gold}`);
// Run offline months — does the crafted estate ever PAY OUT (double settlement)?
const ser = serializeGameState(h, NOW);
const { restored } = simulateOfflineProgress(ser as any, NOW + 89 * 3600 * 1000);
const h2: any = hydrateGameState(restored as any);
console.log(`after 89h offline (3 monthly processors): heir wealth=${h2.citizens.find((c: any) => c.id === heirId)?.wealth} palace=${h2.palaceOfPeople.gold} treasury=${h2.gold} estates=${h2.estates.length}`);
console.log(heirW0 === h2.citizens.find((c: any) => c.id === heirId)?.wealth ? 'NO PAYOUT — double-settlement defense HELD (estate record is inert history)' : 'PAYOUT CHANGED — investigate');
console.log('RED-02b DONE');
