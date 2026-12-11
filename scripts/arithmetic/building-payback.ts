/**
 * The game's buildings: what one costs, what it returns, and how long it takes to pay for itself.
 *
 * BASIS (all read from the game's own constants, transcribed below so this file runs alone):
 *   - 100 silver to the gold (SILVER_PER_GOLD).
 *   - a month is 30 days, a year is 360 days (MONTH_DAYS).
 *   - a production tick is 24 game-seconds, so a game day is 3,600 ticks (clock.ts).
 *   - a building advances its cycle by one second per tick while it is staffed and fed
 *     (production.ts and chains.ts both do `progress += 1 * pace`), so a cycle of N ticks
 *     completes N/3,600 of a game day.
 *   - output and inputs are valued at the bourse's base buy prices; a household pays the
 *     live bourse price at a staffed bakery's shelf (spending.ts), and the crown's own
 *     bourse sale pays 70 percent of the buy price (SELL_PRICE_RATIO).
 *   - wages are the monthly gold wage per staffed worker (WAGE_BY_THEME).
 *
 * Run: npx tsx scripts/arithmetic/building-payback.ts
 */
const SILVER_PER_GOLD = 100;
const MONTH_DAYS = 30;
const DAYS_PER_YEAR = 12 * MONTH_DAYS;
const TICKS_PER_DAY = 3600;
const SELL_PRICE_RATIO = 0.7;

const PRICE: Record<string, number> = {
  fish: 10, crops: 9, wheat: 9, flour: 14, fruit: 14, lamb: 16, beef: 20, bread: 20,
  wood: 8, water: 4, stone: 12, iron: 20, copper: 20, goldOre: 60, gem: 120,
  tools: 20, jewelry: 220, oil: 20, cotton: 14, flax: 12, cloth: 16, clothes: 20,
  hide: 6, leather: 14, shoes: 20,
};

interface Row {
  id: string; cost: number; wood: number; stone: number; workers: number;
  wageMonth: number; cycle: number; out: string; outAmt: number;
  ins: Array<[string, number]>;
}

const BUILDINGS: Row[] = [
  { id: 'wheat_farm', cost: 30, wood: 1, stone: 0, workers: 2, wageMonth: 10, cycle: 90, out: 'wheat', outAmt: 3, ins: [['water', 1]] },
  { id: 'farm', cost: 30, wood: 1, stone: 0, workers: 2, wageMonth: 10, cycle: 90, out: 'crops', outAmt: 3, ins: [['water', 1]] },
  { id: 'orchard', cost: 55, wood: 1, stone: 0, workers: 2, wageMonth: 10, cycle: 150, out: 'fruit', outAmt: 3, ins: [] },
  { id: 'pasture', cost: 45, wood: 1, stone: 0, workers: 2, wageMonth: 10, cycle: 120, out: 'lamb', outAmt: 2, ins: [['crops', 1]] },
  { id: 'sea', cost: 40, wood: 0, stone: 0, workers: 2, wageMonth: 12, cycle: 60, out: 'fish', outAmt: 2, ins: [] },
  { id: 'well', cost: 20, wood: 0, stone: 1, workers: 0, wageMonth: 8, cycle: 45, out: 'water', outAmt: 3, ins: [] },
  { id: 'bakery', cost: 70, wood: 2, stone: 2, workers: 1, wageMonth: 12, cycle: 60, out: 'bread', outAmt: 2, ins: [['flour', 1], ['water', 1]] },
  { id: 'mill', cost: 60, wood: 2, stone: 2, workers: 1, wageMonth: 12, cycle: 75, out: 'flour', outAmt: 2, ins: [['wheat', 2]] },
  { id: 'restaurant', cost: 120, wood: 3, stone: 2, workers: 2, wageMonth: 12, cycle: 60, out: 'meal', outAmt: 2, ins: [['bread', 1], ['water', 1]] },
  { id: 'cafe', cost: 90, wood: 2, stone: 1, workers: 1, wageMonth: 12, cycle: 45, out: 'drink', outAmt: 2, ins: [['crops', 1], ['water', 1]] },
  { id: 'cotton_farm', cost: 35, wood: 1, stone: 0, workers: 2, wageMonth: 10, cycle: 90, out: 'cotton', outAmt: 3, ins: [['water', 1]] },
  { id: 'flax_farm', cost: 35, wood: 1, stone: 0, workers: 2, wageMonth: 10, cycle: 75, out: 'flax', outAmt: 3, ins: [['water', 1]] },
  { id: 'weaver', cost: 55, wood: 2, stone: 0, workers: 1, wageMonth: 12, cycle: 75, out: 'cloth', outAmt: 2, ins: [['cotton', 2]] },
  { id: 'clothing_factory', cost: 110, wood: 3, stone: 2, workers: 1, wageMonth: 12, cycle: 90, out: 'clothes', outAmt: 2, ins: [['cloth', 2]] },
  { id: 'tannery', cost: 80, wood: 2, stone: 0, workers: 1, wageMonth: 12, cycle: 90, out: 'leather', outAmt: 2, ins: [['water', 1], ['hide', 2]] },
  { id: 'shoe_workshop', cost: 110, wood: 3, stone: 2, workers: 1, wageMonth: 12, cycle: 90, out: 'shoes', outAmt: 2, ins: [['leather', 2]] },
  { id: 'blacksmith', cost: 130, wood: 2, stone: 3, workers: 2, wageMonth: 14, cycle: 120, out: 'tools', outAmt: 2, ins: [['iron', 1]] },
  { id: 'carpenter', cost: 90, wood: 2, stone: 0, workers: 1, wageMonth: 12, cycle: 100, out: 'tools', outAmt: 1, ins: [['wood', 2]] },
  { id: 'forest', cost: 20, wood: 0, stone: 0, workers: 1, wageMonth: 10, cycle: 75, out: 'wood', outAmt: 2, ins: [] },
  { id: 'quarry', cost: 50, wood: 2, stone: 0, workers: 2, wageMonth: 12, cycle: 100, out: 'stone', outAmt: 2, ins: [] },
  { id: 'iron_mine', cost: 110, wood: 3, stone: 0, workers: 3, wageMonth: 14, cycle: 140, out: 'iron', outAmt: 2, ins: [] },
  { id: 'copper_mine', cost: 130, wood: 3, stone: 0, workers: 3, wageMonth: 14, cycle: 150, out: 'copper', outAmt: 2, ins: [] },
  { id: 'gold_mine', cost: 220, wood: 4, stone: 0, workers: 3, wageMonth: 15, cycle: 200, out: 'goldOre', outAmt: 1, ins: [] },
  { id: 'gem_mine', cost: 300, wood: 4, stone: 0, workers: 2, wageMonth: 15, cycle: 260, out: 'gem', outAmt: 1, ins: [] },
  { id: 'oil_well', cost: 180, wood: 3, stone: 0, workers: 2, wageMonth: 15, cycle: 180, out: 'oil', outAmt: 2, ins: [] },
  { id: 'workshop', cost: 160, wood: 4, stone: 2, workers: 3, wageMonth: 14, cycle: 150, out: 'tools', outAmt: 2, ins: [['iron', 1], ['wood', 1]] },
  { id: 'jeweler', cost: 200, wood: 1, stone: 2, workers: 1, wageMonth: 15, cycle: 240, out: 'jewelry', outAmt: 1, ins: [['goldOre', 1], ['gem', 1]] },
];

const gold = (silver: number) => silver / SILVER_PER_GOLD;
const f = (n: number, d = 1) => n.toFixed(d);

interface Result extends Row {
  capital: number; batchesDay: number; takingsDay: number; inputsDay: number;
  wageDay: number; netDay: number; paybackDays: number | null;
  takingsYear: number; inputsYear: number; wageYear: number; netYear: number;
  surplusYear: number; wageShare: number;
}

const results: Result[] = BUILDINGS.map((b) => {
  const batchesDay = TICKS_PER_DAY / b.cycle;
  const takingsDay = gold(b.outAmt * PRICE[b.out] * batchesDay);
  const inputsDay = gold(b.ins.reduce((s, [r, n]) => s + n * PRICE[r] * batchesDay, 0));
  const wageDay = (b.wageMonth * b.workers) / MONTH_DAYS;
  const capital = b.cost + gold(b.wood * PRICE.wood + b.stone * PRICE.stone);
  const netDay = takingsDay - inputsDay - wageDay;
  const surplusYear = (takingsDay - inputsDay) * DAYS_PER_YEAR;
  return {
    ...b, capital, batchesDay, takingsDay, inputsDay, wageDay, netDay,
    paybackDays: netDay > 0 ? capital / netDay : null,
    takingsYear: takingsDay * DAYS_PER_YEAR,
    inputsYear: inputsDay * DAYS_PER_YEAR,
    wageYear: wageDay * DAYS_PER_YEAR,
    netYear: netDay * DAYS_PER_YEAR,
    surplusYear,
    wageShare: surplusYear > 0 ? (wageDay * DAYS_PER_YEAR) / surplusYear : NaN,
  };
});

const pad = (s: string, n: number) => s.padEnd(n);
console.log('=== PAYBACK, FASTEST FIRST (gold, base prices, running continuously) ===');
console.log(pad('building', 18) + 'cost'.padStart(6) + 'hands'.padStart(6) + 'batches/yr'.padStart(11) +
  'takings/yr'.padStart(11) + 'inputs/yr'.padStart(10) + 'wages/yr'.padStart(9) + 'kept/yr'.padStart(9) + 'payback(d)'.padStart(11));
for (const r of [...results].sort((a, b) => (a.paybackDays ?? 1e9) - (b.paybackDays ?? 1e9))) {
  console.log(pad(r.id, 18) + f(r.capital).padStart(6) + String(r.workers).padStart(6) +
    f(r.batchesDay * DAYS_PER_YEAR, 0).padStart(11) + f(r.takingsYear, 0).padStart(11) +
    f(r.inputsYear, 0).padStart(10) + f(r.wageYear, 0).padStart(9) + f(r.netYear, 0).padStart(9) +
    (r.paybackDays === null ? 'never' : f(r.paybackDays, 2)).padStart(11));
}

const bakery = results.find((r) => r.id === 'bakery')!;
console.log('\n=== THE BAKERY, ONE BUILDING ===');
console.log(`cost ${f(bakery.capital)} gold, one hand at ${bakery.wageMonth} gold a month (${f(bakery.wageYear, 0)} a year)`);
console.log(`${bakery.cycle} ticks a batch, ${f(bakery.batchesDay, 0)} batches a day, ${f(bakery.batchesDay * DAYS_PER_YEAR, 0)} a year`);
console.log(`takings ${f(bakery.takingsYear, 0)} a year, inputs ${f(bakery.inputsYear, 0)}, wages ${f(bakery.wageYear, 0)}, kept ${f(bakery.netYear, 0)}`);
console.log(`payback ${f(bakery.paybackDays!, 2)} game days`);
const marginBatch = bakery.outAmt * PRICE[bakery.out] - bakery.ins.reduce((s, [r, n]) => s + n * PRICE[r], 0);
const needBreadYear = ((bakery.wageYear + bakery.capital / 10) * SILVER_PER_GOLD) / marginBatch * bakery.outAmt;
console.log(`ten-year payback needs ${f(needBreadYear, 0)} bread a year = ${f(needBreadYear / bakery.outAmt, 0)} batches = one batch every ${f(DAYS_PER_YEAR / (needBreadYear / bakery.outAmt) * 24, 1)} game hours`);
console.log(`that is a ${f(bakery.batchesDay * DAYS_PER_YEAR / (needBreadYear / bakery.outAmt), 1)} fold cut`);

console.log('\n=== IF THE KINGDOM ONLY EATS WHAT IT CAN (fifty people, one unit a day) ===');
const eaten = 50;
const baked = bakery.batchesDay * bakery.outAmt;
const surplus = baked - eaten;
const costsDay = bakery.inputsDay + bakery.wageDay;
const revenueDay = gold(eaten * PRICE.bread) + gold(surplus * PRICE.bread * SELL_PRICE_RATIO);
console.log(`bakes ${f(baked, 0)} bread a day, eats ${eaten}, surplus ${f(surplus, 0)}`);
console.log(`needs to sell ${f(costsDay * SILVER_PER_GOLD / PRICE.bread, 0)} bread a day to cover flour, water and the hand`);
console.log(`fifty eaten and the surplus at seventy percent: ${f(revenueDay, 2)} gold in, ${f(costsDay, 2)} out, payback ${f(bakery.capital / (revenueDay - costsDay), 1)} days`);
console.log(`the surplus dumped unsold instead: ${f(gold(eaten * PRICE.bread) - costsDay, 2)} gold a day, a loss`);

// Two buildings sell goods the bourse does not price (the cafe's drink and the
// restaurant's meal): their takings are set at the till, not by a bourse price,
// so this arithmetic cannot measure them and they are left out of every total.
const priced = results.filter((r) => Number.isFinite(r.netYear) && r.netYear > 0);
const unpriced = results.filter((r) => !Number.isFinite(r.netYear));
console.log('\n=== ONE OF EVERY BUILDING ===');
const capital = priced.reduce((s, r) => s + r.capital, 0);
const netYear = priced.reduce((s, r) => s + r.netYear, 0);
console.log(`buildings ${priced.length} (unmeasured: ${unpriced.map((r) => r.id + ', its ' + r.out + ' has no bourse price').join('; ')})`);
console.log(` capital ${f(capital, 0)} gold, takings ${f(priced.reduce((s, r) => s + r.takingsYear, 0), 0)} a year, ` +
  `inputs ${f(priced.reduce((s, r) => s + r.inputsYear, 0), 0)}, wages ${f(priced.reduce((s, r) => s + r.wageYear, 0), 0)}, kept ${f(netYear, 0)}`);
console.log(`payback ${f(capital / (netYear / DAYS_PER_YEAR), 1)} days; a seeded kingdom opens with 1,200 to 1,800 gold of treasury, so the set earns that in ${f(1500 / (netYear / DAYS_PER_YEAR), 1)} days`);

console.log('\n=== THE WAGE AS A SHARE OF THE SURPLUS (takings minus inputs) ===');
for (const r of [...priced].sort((a, b) => a.wageShare - b.wageShare))
  console.log(pad(r.id, 18) + 'surplus/yr ' + f(r.surplusYear, 0).padStart(6) + '  wage/yr ' + f(r.wageYear, 0).padStart(5) + '  ' + f(100 * r.wageShare, 1) + '%');

console.log('\n=== WHAT A CYCLE WOULD HAVE TO BE FOR A TEN-YEAR PAYBACK ===');
for (const id of ['bakery', 'wheat_farm', 'well']) {
  const r = results.find((x) => x.id === id)!;
  const ticks = r.cycle * (TICKS_PER_DAY / r.paybackDays!);
  console.log(pad(id, 12) + `${r.cycle} ticks today, payback ${f(r.paybackDays!, 2)} days; ten years needs ${f(ticks, 0)} ticks = ${f(ticks / TICKS_PER_DAY, 1)} game days a batch`);
}
