// RED-05 — PERFORMANCE / DoS via crafted save: 100k citizens, hydrate + first offline month timing.
// Run: bun tests/audit/red-05-dos.ts
import { createFreshGameState, hydrateGameState } from '../../repo/src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../../repo/src/game/save';
import type { PersistedSaveData } from '../../repo/src/game/types';

const NOW = 1_700_000_000_000;
const fresh = createFreshGameState(NOW);
const base = serializeGameState(fresh, NOW);

function timed(name: string, fn: () => void) {
  const t = performance.now(); fn(); console.log(`${name}: ${(performance.now() - t).toFixed(1)}ms`);
}

// scaling series: N citizens (population matched so reconcile keeps them)
for (const n of [100, 1000, 5000, 20000]) {
  const s: any = JSON.parse(JSON.stringify(base));
  const tpl = s.citizens[0];
  s.citizens = Array.from({ length: n }, (_, i) => ({ ...JSON.parse(JSON.stringify(tpl)), id: i + 1, householdId: i + 1 }));
  s.population = n;
  let out = 0;
  timed(`hydrate N=${n}`, () => { out = (hydrateGameState(s as PersistedSaveData) as any).citizens.length; });
  console.log(`   -> citizens out=${out}`);
}
// the headline case: 100k
{
  const n = 100_000;
  const s: any = JSON.parse(JSON.stringify(base));
  const tpl = s.citizens[0];
  const buildT = performance.now();
  s.citizens = Array.from({ length: n }, (_, i) => ({ ...JSON.parse(JSON.stringify(tpl)), id: i + 1, householdId: i + 1 }));
  s.population = n;
  console.log(`build 100k save JSON: ${(performance.now() - buildT).toFixed(1)}ms, jsonBytes=${JSON.stringify(s).length}`);
  let h: any;
  timed('hydrate N=100000', () => { h = hydrateGameState(s as PersistedSaveData); });
  console.log(`   -> citizens out=${h.citizens.length} citizenWealth=${h.citizenWealth}`);
  const ser = serializeGameState(h, NOW);
  timed('offline sim 40 days (<=3 monthly processors) on 100k citizens', () => {
    simulateOfflineProgress(ser as any, NOW + 40 * 3600 * 1000);
  });
  timed('serialize 100k state', () => { serializeGameState(h, NOW); });
  const j = JSON.stringify(ser);
  timed('JSON.stringify 100k save (localStorage write size)', () => { JSON.stringify(ser); });
  console.log(`   save size=${j.length} bytes (${(j.length / 1e6).toFixed(2)} MB) — localStorage quota is typically 5-10MB`);
}
// 100k estates joined to 100k eternal records (worst case for inheritance sanitizers)
{
  const s: any = JSON.parse(JSON.stringify(base));
  s.eternalRecord = Array.from({ length: 100_000 }, (_, i) => ({ citizenId: i + 1, name: 'x', gender: 'm', birthMonth: 0, deathMonth: 0, ageAtDeathYears: 50, causeAr: 'x', householdId: 1, wealthAtDeath: 0, spouseId: null, childCount: 0 }));
  s.estates = Array.from({ length: 100_000 }, (_, i) => ({ citizenId: i + 1, name: 'x', deathMonth: 0, settledMonth: 0, goldFromWealth: 0, trustFoldedGold: 0, liquidationGold: 0, goldTotal: 0, primaryHeirId: null, custodianId: null, shares: [], toPalace: 0, outfitsDonated: 0, homeCubeId: null }));
  s.cemetery = { graves: Array.from({ length: 100_000 }, (_, i) => ({ citizenId: i + 1, cubeId: null, slot: null, buriedMonth: null, visits: 0, lastVisitMonth: null })) };
  let h: any;
  timed('hydrate 100k eternal+estates+graves', () => { h = hydrateGameState(s as PersistedSaveData); });
  console.log(`   -> estates=${h.estates.length} graves=${h.cemetery.graves.length} eternal=${h.eternalRecord.length}`);
}
// ledger bomb: MAX_LEDGER_ENTRIES enforcement
{
  const s: any = JSON.parse(JSON.stringify(base));
  s.ledger = Array.from({ length: 1_000_000 }, (_, i) => ({ id: `led-1-${i}`, day: 1, kind: 'gift', amount: 1, labelAr: 'x' }));
  let h: any;
  timed('hydrate 1M ledger entries', () => { h = hydrateGameState(s as PersistedSaveData); });
  console.log(`   -> ledger out=${h.ledger.length}`);
}
console.log('\nRED-05 DONE');
