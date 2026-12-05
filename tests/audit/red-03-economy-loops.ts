// RED-03 — ECONOMY EXPLOITS via legitimate reducer actions only (no save editing).
// Run: bun tests/audit/red-03-economy-loops.ts
import { createFreshGameState, gameReducer, type GameAction } from '../../repo/src/game/gameState';
import { totalWorldGold } from '../../repo/src/game/goldLedger';
import { applyVisaArrivalsLocally } from '../../repo/src/game/visas';
import type { GameState } from '../../repo/src/game/types';

const NOW = 1_700_000_000_000;
const W = (s: GameState) => totalWorldGold(s as any);
const rich = (): GameState => {
  const s = createFreshGameState(NOW);
  return { ...s, level: 2 as const, gold: 100000, palaceOfPeople: { gold: 100000, heldEstates: 0 }, warehouse: { ...s.warehouse, fish: 1000, wheat: 1000, wood: 1000 } };
};
const act = (s: GameState, a: any) => gameReducer(s, a as GameAction);

console.log('=== 3a. Bourse buy/sell round-trip within one month (price-impact arbitrage) ===');
{
  let s = rich(); const w0 = W(s);
  for (let i = 0; i < 50; i++) {
    s = act(s, { type: 'TRADE_RESOURCE', resource: 'fish', side: 'buy', quantity: 100 });
    s = act(s, { type: 'TRADE_RESOURCE', resource: 'fish', side: 'sell', quantity: 100 });
  }
  console.log(`world before=${w0} after 50 round-trips=${W(s)} drift=${W(s) - w0} treasury=${s.gold} palace=${s.palaceOfPeople.gold} fish=${s.warehouse.fish}`);
}
console.log('=== 3b. BUY_MATERIALS fractional / negative / huge quantities ===');
{
  let s = rich(); const w0 = W(s); const wh0 = s.warehouse.wood;
  s = act(s, { type: 'BUY_MATERIALS', items: { wood: 0.5 } });
  console.log(`qty=0.5 -> wood ${wh0} -> ${s.warehouse.wood}, world drift=${W(s) - w0}, gold=${s.gold}`);
  let s2 = rich();
  s2 = act(s2, { type: 'BUY_MATERIALS', items: { wood: -100 } });
  console.log(`qty=-100 -> wood=${s2.warehouse.wood} gold=${s2.gold} (unchanged = held)`);
  let s3 = rich();
  s3 = act(s3, { type: 'BUY_MATERIALS', items: { wood: NaN } });
  console.log(`qty=NaN -> wood=${s3.warehouse.wood} gold=${s3.gold}`);
}
console.log('=== 3c. TRADE_RESOURCE hostile quantities ===');
{
  let s = rich(); const w0 = W(s);
  s = act(s, { type: 'TRADE_RESOURCE', resource: 'fish', side: 'sell', quantity: -500 });
  console.log(`sell qty=-500 -> fish=${s.warehouse.fish} world drift=${W(s) - w0}`);
  let s2 = rich();
  s2 = act(s2, { type: 'TRADE_RESOURCE', resource: 'fish', side: 'buy', quantity: 1e12 });
  console.log(`buy qty=1e12 -> fish=${s2.warehouse.fish} gold=${s2.gold} palace=${s2.palaceOfPeople.gold} world=${W(s2)}`);
}
console.log('=== 3d. RETURN_MARKET_STOCK with NO prior reservation (resource minting) ===');
{
  let s = rich(); const fish0 = s.warehouse.fish; const w0 = W(s);
  for (let i = 0; i < 10; i++) s = act(s, { type: 'RETURN_MARKET_STOCK', resource: 'fish', qty: 10000 });
  console.log(`fish ${fish0} -> ${s.warehouse.fish} after 10x RETURN 10000 with zero listings ever reserved`);
  // convert minted fish to gold via bourse sell
  let s2 = s; s2 = act(s2, { type: 'TRADE_RESOURCE', resource: 'fish', side: 'sell', quantity: 'max' });
  console.log(`then SELL max -> treasury=${s2.gold} palace=${s2.palaceOfPeople.gold} world=${W(s2)} (world before loop=${w0})`);
}
console.log('=== 3e. APPLY_MARKET_PURCHASE underpay / free purchase ===');
{
  let s = rich(); const g0 = s.gold;
  s = act(s, { type: 'APPLY_MARKET_PURCHASE', resource: 'fish', qty: 100000, buyerPays: 0, sellerNameAr: 'x' });
  console.log(`qty=100000 buyerPays=0 -> fish=${s.warehouse.fish} gold=${s.gold} (paid ${g0 - s.gold})`);
  let s2 = rich();
  s2 = act(s2, { type: 'APPLY_MARKET_PURCHASE', resource: 'fish', qty: 100000, buyerPays: 1e12, sellerNameAr: 'x' });
  console.log(`qty=100000 buyerPays=1e12 (gold only 100000) -> fish=${s2.warehouse.fish} gold=${s2.gold} (full qty granted while gold clamped at 0 = underpay mint)`);
}
console.log('=== 3f. COLLECT_MARKET_CLAIMS / COLLECT_EMBASSY_PAYMENTS replay with increasing timestamps ===');
{
  let s = rich(); const w0 = W(s);
  for (let i = 1; i <= 5; i++) s = act(s, { type: 'COLLECT_MARKET_CLAIMS', collectedGold: 100000, claimUpdatedAt: i * 1000 });
  console.log(`5x collect 100000 with claimUpdatedAt 1000..5000 -> gold=${s.gold} world drift=${W(s) - w0}`);
  let s2 = rich();
  s2 = act(s2, { type: 'COLLECT_MARKET_CLAIMS', collectedGold: 5000, claimUpdatedAt: 5000 });
  s2 = act(s2, { type: 'COLLECT_MARKET_CLAIMS', collectedGold: 5000, claimUpdatedAt: 5000 }); // exact replay, same ts
  console.log(`exact replay same timestamp -> gold=${s2.gold} (started 100000; +5000 once = held, +10000 = replay vuln)`);
  let s3 = rich(); const w3 = W(s3);
  for (let i = 1; i <= 3; i++) s3 = act(s3, { type: 'COLLECT_EMBASSY_PAYMENTS', collectedGold: 50000, claimUpdatedAt: i });
  console.log(`3x embassy collect 50000 -> gold=${s3.gold} drift=${W(s3) - w3}`);
}
console.log('=== 3g. SYNC_WORLD_BOURSE forged prices -> trade arbitrage ===');
{
  let s = rich();
  const forgedPrices = { ...s.prices, fish: 100000 };
  s = act(s, { type: 'SYNC_WORLD_BOURSE', prices: forgedPrices, inflationIndex: 100 });
  const w0 = W(s);
  s = act(s, { type: 'TRADE_RESOURCE', resource: 'fish', side: 'sell', quantity: 100 });
  console.log(`prices.fish forced to 100000 via SYNC -> sell 100 fish: treasury=${s.gold} palace=${s.palaceOfPeople.gold} world drift=${W(s) - w0} (palace-capped drain, world-neutral unless palace forged too)`);
}
console.log('=== 3h. Bank loan cycle: TAKE_LOAN -> REPAY -> TAKE (interest mint?) ===');
{
  let s = rich();
  const owned = s.cubes.filter((c) => c.owner === 'player' && !c.themeId).map((c) => c.id);
  const w0 = W(s);
  const r = act(s, { type: 'TAKE_LOAN', principal: 1000, termMonths: 3, collateralCubeIds: owned.slice(0, 2) });
  console.log(`TAKE_LOAN 1000 -> success=${r.bankLoans.length > s.bankLoans.length} gold=${r.gold} bank=${r.peoplesBank.gold} world=${W(r)} drift=${W(r) - w0} loans=${JSON.stringify(r.bankLoans.map((l: any) => ({ p: l.principal, repay: l.repayable })))}`);
  const r2 = act(r, { type: 'REPAY_LOAN_FULL' });
  console.log(`REPAY_FULL -> gold=${r2.gold} bank=${r2.peoplesBank.gold} world=${W(r2)} drift vs start=${W(r2) - w0} trust=${r2.bankTrust}`);
}
console.log('=== 3i. Visa arrivals with forged snapshot wealth (cross-kingdom mint) ===');
{
  const s = rich(); const w0 = W(s);
  const arrivals = Array.from({ length: 10 }, (_, i) => ({
    visaId: `forged-visa-${i}`, fromUid: 'attacker', fromKingdomNameAr: 'x', month: 0,
    snapshot: { name: 'مهاجر', gender: 'm' as const, ageMonths: 300, attributes: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 }, wealth: 1_000_000_000 },
  }));
  const s2 = act(s, { type: 'APPLY_VISA_ARRIVALS', arrivals });
  console.log(`10 arrivals x wealth 1e9 -> citizens ${s.citizens.length} -> ${s2.citizens.length}, citizenWealth ${s.citizenWealth} -> ${s2.citizenWealth}, world drift=${W(s2) - w0}`);
  // replay same visaIds
  const s3 = act(s2, { type: 'APPLY_VISA_ARRIVALS', arrivals });
  console.log(`replay same visaIds -> citizens=${s3.citizens.length} citizenWealth=${s3.citizenWealth} (unchanged = dedupe held)`);
}
console.log('=== 3j. SET_TAX_POLICY grant cycling (monthly grant mint?) — policy set only, payout is monthly-processor side ===');
{
  let s = rich();
  for (let i = 0; i < 5; i++) { s = act(s, { type: 'SET_TAX_POLICY', mode: 'grant', percent: 100 }); s = act(s, { type: 'SET_TAX_POLICY', mode: 'none', percent: 0 }); }
  console.log(`5x grant/none toggle -> gold=${s.gold} world=${W(s)} (no instant payout = held at reducer level)`);
}
console.log('\nRED-03 DONE (transferGold abuse is in red-03b)');
