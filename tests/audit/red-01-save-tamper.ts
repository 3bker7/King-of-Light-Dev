// RED-01 — SAVE TAMPERING: mutate a real serialized save, hydrate, report accepted vs rejected.
// Run: bun tests/audit/red-01-save-tamper.ts   (from ~/workspace/king-of-light-review)
import { createFreshGameState, hydrateGameState } from '../../repo/src/game/gameState';
import { serializeGameState } from '../../repo/src/game/save';
import { totalWorldGold } from '../../repo/src/game/goldLedger';
import type { PersistedSaveData } from '../../repo/src/game/types';

const NOW = 1_700_000_000_000;
const fresh = createFreshGameState(NOW);
const base = serializeGameState(fresh, NOW);
const clone = (): any => JSON.parse(JSON.stringify(base));
const world = (s: any) => totalWorldGold(s);

console.log('=== BASELINE (fresh game) ===');
console.log(`gold=${fresh.gold} citizenWealth=${fresh.citizenWealth} palace=${fresh.palaceOfPeople.gold} bank=${fresh.peoplesBank.gold} world=${world(fresh)} pop=${fresh.population} citizens=${fresh.citizens.length}`);
console.log(`citizen[0] id=${fresh.citizens[0].id} wealth=${fresh.citizens[0].wealth} warehouse.fish=${fresh.warehouse.fish}`);

function attempt(name: string, mutate: (s: any) => void, probe: (h: any) => string) {
  const s = clone();
  try { mutate(s); } catch (e) { console.log(`\n[${name}] MUTATION THREW: ${e}`); return; }
  try {
    const h: any = hydrateGameState(s as PersistedSaveData);
    console.log(`\n[${name}] HYDRATED OK -> ${probe(h)} | world=${world(h)}`);
  } catch (e) {
    console.log(`\n[${name}] HYDRATE THREW (rejected by crash): ${String(e).slice(0, 200)}`);
  }
}

// 1a. Treasury gold -> 10^12
attempt('1a gold=1e12', (s) => { s.gold = 1e12; }, (h) => `gold=${h.gold}`);
// 1b. gold = Infinity / NaN (direct objects — JSON 1e999 parses to Infinity in the real load path)
attempt('1b gold=Infinity', (s) => { s.gold = Infinity; }, (h) => `gold=${h.gold} isFinite=${Number.isFinite(h.gold)}`);
attempt('1b2 gold=NaN', (s) => { s.gold = NaN; }, (h) => `gold=${h.gold} isNaN=${Number.isNaN(h.gold)}`);
// 1c. citizen wealth attacks
attempt('1c1 citizen wealth=-500', (s) => { s.citizens[0].wealth = -500; }, (h) => `citizen[0].wealth=${h.citizens.find((c: any) => c.id === s0id(h))?.wealth ?? h.citizens[0].wealth} citizenWealth=${h.citizenWealth}`);
function s0id(h: any) { return h.citizens[0]?.id; }
attempt('1c2 citizen wealth=1e308', (s) => { s.citizens[0].wealth = 1e308; }, (h) => `maxCitizenWealth=${Math.max(...h.citizens.map((c: any) => c.wealth))} citizenWealth=${h.citizenWealth}`);
attempt('1c3 citizen wealth="99999" (string)', (s) => { s.citizens[0].wealth = '99999'; }, (h) => `citizenWealth=${h.citizenWealth} typeof=${typeof h.citizens[0].wealth}`);
attempt('1c4 citizen wealth={} (object)', (s) => { s.citizens[0].wealth = { gold: 5 }; }, (h) => `citizenWealth=${h.citizenWealth}`);
attempt('1c5 citizen wealth=NaN', (s) => { s.citizens[0].wealth = NaN; }, (h) => `citizenWealth=${h.citizenWealth}`);
// 1d. warehouse attacks (hydrate passes warehouse through — probe post-hydrate values)
attempt('1d1 warehouse.fish=-100', (s) => { s.warehouse.fish = -100; }, (h) => `warehouse.fish=${h.warehouse.fish}`);
attempt('1d2 warehouse.fish=1e12', (s) => { s.warehouse.fish = 1e12; }, (h) => `warehouse.fish=${h.warehouse.fish}`);
attempt('1d3 warehouse.fish="5000" (string)', (s) => { s.warehouse.fish = '5000'; }, (h) => `warehouse.fish=${JSON.stringify(h.warehouse.fish)} typeof=${typeof h.warehouse.fish}`);
attempt('1d4 warehouse.wheat=Infinity', (s) => { s.warehouse.wheat = Infinity; }, (h) => `warehouse.wheat=${h.warehouse.wheat}`);
// 1e. satisfaction / reputation forgery (satisfaction is recomputed — expect defense)
attempt('1e1 satisfaction=999, reputation=999', (s) => { s.satisfaction = 999; s.reputation = 999; }, (h) => `satisfaction=${h.satisfaction} reputation=${h.reputation}`);
attempt('1e2 satisfaction=-50, reputation=-50', (s) => { s.satisfaction = -50; s.reputation = -50; }, (h) => `satisfaction=${h.satisfaction} reputation=${h.reputation}`);
// 1f. clock jump: totalMonths huge
attempt('1f totalMonths=1e9', (s) => { s.totalMonths = 1e9; }, (h) => `totalMonths=${h.totalMonths} citizens=${h.citizens.length} pop=${h.population}`);
attempt('1f2 day=1e9 (totalMonths derived)', (s) => { s.day = 1e9; s.totalMonths = 0; }, (h) => `day=${h.day} totalMonths=${h.totalMonths}`);
// 1g. citizen duplication: same citizen x50, population set to match so reconcile keeps them
attempt('1g citizen x50 copies (same id, template wealth=1000)', (s) => {
  const c0 = s.citizens[0];
  c0.wealth = 1000;
  s.citizens = Array.from({ length: 50 }, () => JSON.parse(JSON.stringify(c0)));
  s.population = 50;
  s.citizenWealth = 1000;
}, (h) => `citizens=${h.citizens.length} uniqueIds=${new Set(h.citizens.map((c: any) => c.id)).size} citizenWealth=${h.citizenWealth} (ONE citizen with 1000 became ${h.citizenWealth} — measured x50)`);
// NOTE: cases 1j (population=100000) and population=Infinity from the tail probes live in
// red-05-dos.ts / findings — population=Infinity HANGS hydrate forever (infinite reconcile
// growth loop), population=10000 takes ~8s (quadratic). Do not add them here without a timeout.
// 1h. bank / palace / loans forgery
attempt('1h1 peoplesBank.gold=1e12', (s) => { s.peoplesBank.gold = 1e12; }, (h) => `bank.gold=${h.peoplesBank.gold}`);
attempt('1h2 palaceOfPeople.gold=1e12, heldEstates=1e12', (s) => { s.palaceOfPeople = { gold: 1e12, heldEstates: 1e12 }; }, (h) => `palace.gold=${h.palaceOfPeople.gold} heldEstates=${h.palaceOfPeople.heldEstates}`);
attempt('1h3 peoplesBank.gold="1e12" string / NaN', (s) => { s.peoplesBank.gold = NaN; }, (h) => `bank.gold=${h.peoplesBank.gold} world=${world(h)}`);
attempt('1h4 forged bankLoans (negative repayable, huge principal)', (s) => {
  s.bankLoans = [{ id: 'loan-forged', principal: 1e9, repayable: -5000, termMonths: 12, monthsPaid: 0, monthlyInstallment: -100, deferredDue: -1000, status: 'active', collateralCubeIds: [], startMonth: 0 }];
}, (h) => `bankLoans=${JSON.stringify(h.bankLoans)}`);
// 1i. prices forgery (hydrate passes prices through)
attempt('1i1 prices.fish=1 (crash price)', (s) => { s.prices.fish = 1; }, (h) => `prices.fish=${h.prices.fish}`);
attempt('1i2 prices.fish=1e9, prices.goldOre=-5', (s) => { s.prices.fish = 1e9; s.prices.goldOre = -5; }, (h) => `prices.fish=${h.prices.fish} prices.goldOre=${h.prices.goldOre} inflationIndex=${h.inflationIndex}`);
// 1j. population forgery without citizens (reconcile must invent or clamp)
attempt('1j population=100000, citizens unchanged (10)', (s) => { s.population = 100000; }, (h) => `pop=${h.population} citizens=${h.citizens.length} citizenWealth=${h.citizenWealth}`);
attempt('1j2 population=Infinity', (s) => { s.population = Infinity; }, (h) => `pop=${h.population} citizens=${h.citizens.length}`);
attempt('1j3 population=-100', (s) => { s.population = -100; }, (h) => `pop=${h.population} citizens=${h.citizens.length}`);
// 1k. arrears / dailyShopGold / inflationIndex
attempt('1k inflationIndex=1e9, dailyShopGold=1e9', (s) => { s.inflationIndex = 1e9; s.dailyShopGold = 1e9; }, (h) => `inflationIndex=${h.inflationIndex} dailyShopGold=${h.dailyShopGold}`);
// 1l. nextCitizenId forgery
attempt('1l nextCitizenId=-5 / 1e12', (s) => { s.nextCitizenId = 1e12; }, (h) => `nextCitizenId=${h.nextCitizenId}`);
console.log('\nRED-01 DONE');
