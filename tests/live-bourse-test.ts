// V3.76 live bourse + broker chain harness. Run: bun tests/live-bourse-test.ts
import {
  applyInstantTrades,
  brokerQuote,
  chooseBroker,
  createReceipt,
  verifyReceiptChain,
  shouldFlushSync,
  buildSyncBatch,
  ageLots,
  FUTURE_GOODS_CATALOG,
  CHAIN_REGISTRY,
  validateChainRegistry,
  BatchLedger,
  marketDepth,
  brokerDecide,
  chooseBrokerLanded,
  validateRecipes,
  WHEAT_RECIPES,
  germinationYieldFactor,
  advanceSoil,
} from '../src/game/liveBourse';
import { createInitialPrices } from '../src/game/constants';
import { posGoods } from '../src/game/foodChannel';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

// 1) Instant: a real demand trade moves the mid price in the SAME call (no day wait)
{
  const prices = createInitialPrices();
  const r = applyInstantTrades(prices, {}, [{ resource: 'wheat', qty: 12, side: 'demand', stock: 20 }]);
  check('instant demand raises wheat same second', r.prices.wheat > prices.wheat, `${prices.wheat}->${r.prices.wheat}`);
  const r2 = applyInstantTrades(r.prices, r.pressure, [{ resource: 'wheat', qty: 20, side: 'supply', stock: 200 }]);
  check('instant supply lowers wheat same second', r2.prices.wheat < r.prices.wheat, `${r.prices.wheat}->${r2.prices.wheat}`);
  // small trade: quote pressure recorded instantly, no fake full-step ratchet
  const r3 = applyInstantTrades(prices, {}, [{ resource: 'wheat', qty: 1, side: 'demand', stock: 100 }]);
  check('tiny trade records pressure, no ratchet', r3.prices.wheat === prices.wheat && (r3.pressure.wheat ?? 0) > 0);
  // no volume cap: a huge cornering trade executes in full (price moves, qty not clipped)
  const r4 = applyInstantTrades(prices, {}, [{ resource: 'wheat', qty: 100000, side: 'demand', stock: 10 }]);
  check('no trading cap / monopoly allowed, price absorbs it', r4.appliedQty === 100000 && r4.prices.wheat > prices.wheat * 2);
  check('price floor 0.5 silver, never zero/negative', applyInstantTrades(prices, {}, [{ resource: 'water', qty: 99999, side: 'supply', stock: 99999 }]).prices.water >= 0.5);
}
// 2) Broker quote: inventory, liquidity, margin, reputation, competition, risk
{
  const scarce = brokerQuote({ resource: 'bread', midSilver: 20, stock: 2, capacity: 600, cashSilver: 100000, reputation: 50, competitors: 0 });
  const glutted = brokerQuote({ resource: 'bread', midSilver: 20, stock: 500, capacity: 600, cashSilver: 100000, reputation: 50, competitors: 0 });
  check('scarce broker asks more and bids more', scarce.askSilver > glutted.askSilver && scarce.bidSilver > glutted.bidSilver, JSON.stringify({ scarce, glutted }));
  check('bid < ask always (real margin)', scarce.bidSilver < scarce.askSilver && glutted.bidSilver < glutted.askSilver);
  const competed = brokerQuote({ resource: 'bread', midSilver: 20, stock: 100, capacity: 600, cashSilver: 100000, reputation: 50, competitors: 5 });
  const monopoly = brokerQuote({ resource: 'bread', midSilver: 20, stock: 100, capacity: 600, cashSilver: 100000, reputation: 50, competitors: 0 });
  check('competition narrows spread, monopoly wider but still trades', (competed.askSilver - competed.bidSilver) < (monopoly.askSilver - monopoly.bidSilver) && monopoly.askSilver > 0);
  const broke = brokerQuote({ resource: 'wheat', midSilver: 9, stock: 0, capacity: 600, cashSilver: 0, reputation: 50, competitors: 1 });
  check('no liquidity = cannot buy (maxBuyQty 0), honestly', broke.maxBuyQty === 0);
  const trusted = brokerQuote({ resource: 'wheat', midSilver: 9, stock: 50, capacity: 600, cashSilver: 10000, reputation: 95, competitors: 1 });
  const shady = brokerQuote({ resource: 'wheat', midSilver: 9, stock: 50, capacity: 600, cashSilver: 10000, reputation: 5, competitors: 1 });
  check('reputation narrows spread', (trusted.askSilver - trusted.bidSilver) < (shady.askSilver - shady.bidSilver));
}
// 3) Nearest broker choice includes transport cost
{
  const near = { id: 'near', distanceCells: 1, quote: brokerQuote({ resource: 'wheat', midSilver: 9, stock: 50, capacity: 600, cashSilver: 10000, reputation: 50, competitors: 1 }) };
  const farCheap = { id: 'far', distanceCells: 30, quote: { ...near.quote, askSilver: near.quote.askSilver - 0.5, bidSilver: near.quote.bidSilver + 0.5 } };
  check('nearest wins when transport eats the price edge', chooseBroker([farCheap, near], 'buy')?.id === 'near');
  check('empty broker list = null, no invented shop', chooseBroker([], 'buy') === null);
}
// 4) Receipts: hash chain, tamper + replay detection
{
  const a = createReceipt(null, { id: 'k1-1', seq: 1, tick: 10, resource: 'wheat', qty: 4, priceSilver: 36, buyer: 'shop:1', seller: 'farm:2' });
  const b = createReceipt(a, { id: 'k1-2', seq: 2, tick: 11, resource: 'flour', qty: 4, priceSilver: 56, buyer: 'bakery:3', seller: 'shop:1' });
  check('valid chain verifies', verifyReceiptChain([a, b]).ok);
  check('tampered qty detected', !verifyReceiptChain([a, { ...b, qty: 400 }]).ok);
  check('replay (duplicate id/seq) detected', !verifyReceiptChain([a, b, b]).ok);
  check('broken link detected', !verifyReceiptChain([b]).ok);
}
// 5) Sync batching: never a write per second
{
  check('no flush at 5s/3 receipts', !shouldFlushSync({ pending: 3, lastFlushMs: 0, nowMs: 5000 }));
  check('flush at 60s', shouldFlushSync({ pending: 3, lastFlushMs: 0, nowMs: 60000 }));
  check('flush at 50 receipts', shouldFlushSync({ pending: 50, lastFlushMs: 0, nowMs: 5000 }));
  check('no flush when empty', !shouldFlushSync({ pending: 0, lastFlushMs: 0, nowMs: 999999 }));
  const a = createReceipt(null, { id: 'k1-1', seq: 1, tick: 10, resource: 'wheat', qty: 4, priceSilver: 36, buyer: 'shop:1', seller: 'farm:2' });
  const batch = buildSyncBatch('uid1', [a], 123456);
  check('batch payload is one doc, monotonic seq range', batch.docId === 'uid1_1_1' && batch.count === 1 && batch.headHash === a.hash);
}
// 6) Lots: spoilage + quality decay, ledgered
{
  const r = ageLots([{ qty: 10, bornTick: 0, quality: 100 }], 'bread', 4 * 3600);
  check('bread spoils after shelf life, counted not vanished', r.spoiled === 10 && r.lots.length === 0);
  const r2 = ageLots([{ qty: 10, bornTick: 0, quality: 100 }], 'wheat', 10 * 3600);
  check('wheat keeps, quality decays', r2.spoiled === 0 && r2.lots[0].quality < 100 && r2.lots[0].quality > 0);
}
// 7) Shop sells bread to people (broker chain endpoint)
check('shop shelf includes bread', posGoods({ cubeId: 1, slot: 0, themeId: 'shop', ownerId: null, storeKey: '1:0' }).includes('bread'));
// 8) Future goods catalog depth
check('future catalog has staged chains', FUTURE_GOODS_CATALOG.length >= 12 && FUTURE_GOODS_CATALOG.every(g => g.stage && g.producerAr && g.buyerAr));

check('chain registry valid, traced to origin', validateChainRegistry().ok, validateChainRegistry().problemsAr.join(';'));
check('seeds node live, before wheat', CHAIN_REGISTRY.find(n=>n.id==='seeds')?.live === true && CHAIN_REGISTRY.find(n=>n.id==='wheat')?.inputs[0].good === 'seeds');
{
  const led = new BatchLedger();
  check('batch create+capacity', led.create({id:'b1',good:'seeds',qty:10,quality:90,owner:'shop',location:'shop:1',bornTick:0,recipeVersion:1},600).ok);
  check('duplicate batch refused', !led.create({id:'b1',good:'seeds',qty:1,quality:90,owner:'x',location:'y',bornTick:0,recipeVersion:1},600).ok);
  check('unknown batch is null not zero', led.get('nope') === null);
  check('over-consume refused whole', !led.consume('b1', 11).ok && led.get('b1')!.qty === 10);
  check('consume deducts', led.consume('b1', 4).ok && led.get('b1')!.qty === 6);
  led.spoil('b1', 1);
  check('batch conservation audit', led.audit().ok, JSON.stringify(led.audit()));
  const q = brokerQuote({resource:'wheat',midSilver:9,stock:50,capacity:600,cashSilver:10000,reputation:50,competitors:1});
  const depth = marketDepth([q], 9);
  check('market depth best bid/ask/last', depth.bestBidSilver === q.bidSilver && depth.bestAskSilver === q.askSilver && depth.lastPriceSilver === 9);
  check('slippage grows with qty', depth.slippageFor(100) > depth.slippageFor(1));
  check('broker refuses without liquidity', brokerDecide({quote:{...q,maxBuyQty:0},qty:4,cashSilver:0,reputation:50,expectedMove:0,creditLimitSilver:0}).action === 'refuse');
  check('broker speculates on scarcity signal', brokerDecide({quote:q,qty:4,cashSilver:10000,reputation:50,expectedMove:0.8,creditLimitSilver:0}).action === 'speculate');
  check('broker credit bounded', brokerDecide({quote:q,qty:4,cashSilver:0,reputation:50,expectedMove:0,creditLimitSilver:1}).action === 'refuse');
  const landed = chooseBrokerLanded([
    {id:'cheap-bad',distanceCells:1,quote:{...q,askSilver:q.askSilver-1},quality:10,trust:5,waitTicks:500},
    {id:'near-good',distanceCells:2,quote:q,quality:95,trust:90,waitTicks:0},
  ],'buy');
  check('landed cost includes quality/trust/wait', landed?.id === 'near-good');
  const known = new Set(['seeds','wheat','flour','bread','water','fertilizer','manure','bran','straw','salt','yeast','fuel','ash']);
  check('wheat recipes valid, no creation loop', validateRecipes(WHEAT_RECIPES, known).ok, validateRecipes(WHEAT_RECIPES, known).problemsAr.join(';'));
  check('creation loop detected', !validateRecipes([{id:'x',version:1,output:{good:'wheat',qty:10},inputs:[{good:'wheat',qty:1}],byproducts:[],labour:1,toolWear:0,lossRate:0,seasonAr:'',experienceAr:''}],known).ok);
  const soil = {fertility:80,moisture:50,salinity:10,degradation:10};
  check('germination quality matters', germinationYieldFactor(95,soil) > germinationYieldFactor(30,soil));
  check('cropping degrades, manure/fallow restore', advanceSoil(soil,'crop').fertility < soil.fertility && advanceSoil(soil,'fallow').fertility > soil.fertility && advanceSoil(soil,'crop_with_manure').fertility > advanceSoil(soil,'crop').fertility);
}
console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
