// RED-03b — transferGold primitive abuse (the choke point every gold movement should pass).
// Run: bun tests/audit/red-03b-transfer-abuse.ts
import { createFreshGameState } from '../../repo/src/game/gameState';
import { transferGold, totalWorldGold } from '../../repo/src/game/goldLedger';

const NOW = 1_700_000_000_000;
const s0: any = createFreshGameState(NOW);
const slice = (s: any) => ({ gold: s.gold, citizenWealth: s.citizenWealth, palaceOfPeople: s.palaceOfPeople, peoplesBank: s.peoplesBank, ledger: s.ledger, day: s.day, citizens: s.citizens });
const W = (x: any) => totalWorldGold(x);
console.log(`baseline world=${W(s0)} treasury=${s0.gold} citizens=${s0.citizenWealth} palace=${s0.palaceOfPeople.gold} bank=${s0.peoplesBank.gold}`);

for (const [name, params] of [
  ['negative amount -1000 treasury->citizens', { from: 'treasury', to: 'citizens', amount: -1000, kind: 'gift', labelAr: 'x' }],
  ['NaN amount', { from: 'treasury', to: 'citizens', amount: NaN, kind: 'gift', labelAr: 'x' }],
  ['Infinity amount', { from: 'treasury', to: 'citizens', amount: Infinity, kind: 'gift', labelAr: 'x' }],
  ['self transfer treasury->treasury 100', { from: 'treasury', to: 'treasury', amount: 100, kind: 'gift', labelAr: 'x' }],
  ['fractional 0.9', { from: 'treasury', to: 'citizens', amount: 0.9, kind: 'gift', labelAr: 'x' }],
  ['amount > balance (exact=false) 1e12 from treasury(500)', { from: 'treasury', to: 'citizens', amount: 1e12, kind: 'gift', labelAr: 'x' }],
  ['amount > balance (exact=true) 1e12', { from: 'treasury', to: 'citizens', amount: 1e12, kind: 'gift', labelAr: 'x', exact: true }],
  ['shares: pay citizen MORE than requested via duplicate shares', { from: 'treasury', to: 'citizens', amount: 10, kind: 'gift', labelAr: 'x', citizenShares: [{ citizenId: s0.citizens[0].id, amount: 1e9 }, { citizenId: s0.citizens[0].id, amount: 1e9 }] }],
  ['shares: drain citizens with forged share > wealth', { from: 'citizens', to: 'treasury', amount: 1e9, kind: 'tax', labelAr: 'x', citizenShares: [{ citizenId: s0.citizens[0].id, amount: 1e9 }] }],
  ['shares: nonexistent citizenId 999999', { from: 'treasury', to: 'citizens', amount: 10, kind: 'gift', labelAr: 'x', citizenShares: [{ citizenId: 999999, amount: 10 }] }],
] as Array<[string, any]>) {
  const st = slice(JSON.parse(JSON.stringify(s0)));
  // JSON round-trip kills NaN/Infinity params — rebuild params after clone for those cases is unnecessary:
  // transferGold receives params directly here (not via JSON), state clone via JSON is fine (state has no NaN).
  const r = transferGold(st, params);
  console.log(`${name}: ok=${r.ok} moved=${r.moved} world ${W(st)} -> ${W(r.state)} treasury=${r.state.gold} citizenWealth=${r.state.citizenWealth}`);
}
console.log('\nRED-03b DONE');
