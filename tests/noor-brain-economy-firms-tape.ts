// Recording the thousand-year tape in chunks, from this repo's own kingdom.
//
//   npx tsx tests/noor-brain-economy-firms-tape.ts 500 none /tmp/eco500.json /tmp/tape-parts.jsonl
//   npx tsx tests/noor-brain-economy-firms-tape.ts 650 /tmp/eco500.json /tmp/eco650.json /tmp/tape-parts.jsonl
//   ... and so on, then assemble the parts into a tape.
//
// Arguments: the year to record to, the kingdom snapshot to resume from ("none" to start fresh), where to write the next
// snapshot, and the file the years are appended to (one JSON line per year: the row a firm meets and the townsmen who
// could have opened a workshop). The kingdom is seed 20261205 with the brakes on, culture and schooling emerging, the
// line of rulers on, and the B3 soil settings the thousand-year table was produced on.
//
// Resuming is exact: the snapshot carries the people, the firms, the crown, the ground, the two emergent stocks and the
// line of rulers with its own generator.
import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
import { Economy } from '../src/ai/noor-brain/economy/Economy';
import { yearRecord, worldIndex, B3_SOIL, type KingdomView } from '../src/ai/noor-brain/economy/EconomyWorldTape';
import { clearFoodPrice } from '../src/ai/noor-brain/economy/EconomyFoodMarket';

// FOOD MARKET=1 in the environment records the corrected world, where the price of food answers the shortage instead of
// stopping at 9.0 (EconomyFoodMarket). The default records the world as it stands, so nothing already measured moves.
const FOOD_MARKET = process.env.FOOD_MARKET === '1';
const [, , targetArg, inPath, outPath, partsPath] = process.argv;
const target = Number(targetArg);
if (!Number.isFinite(target) || !outPath || !partsPath) {
  console.error('usage: noor-brain-economy-firms-tape.ts <year-to-record-to> <snapshot|none> <next-snapshot> <parts.jsonl>');
  process.exit(2);
}
const SEED = 20261205;
const YEARS = 1000;
// where the last call got to, if it was cut short: a progress snapshot every twenty years means a killed call costs twenty
const progressPath = `${outPath}.progress`;
const from = existsSync(progressPath) ? progressPath : inPath;
const eco = from && from !== 'none'
  ? Economy.fromState(JSON.parse(readFileSync(from, 'utf8')))
  : new Economy({ seed: SEED, limits_enabled: true, ...B3_SOIL }, undefined, undefined, { kings: true, emergence: true });
// years already in the parts file are not recorded twice: the kingdom is deterministic, so the walk back to them is the
// same years again and the file keeps one line per year
const recorded = new Set<number>();
if (existsSync(partsPath)) {
  for (const line of readFileSync(partsPath, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    recorded.add(JSON.parse(line).row.year as number);
  }
}
const k = (eco as unknown as { k: KingdomView }).k;
const widx = worldIndex(SEED, YEARS);
const startedAt = Date.now();
while (eco.year < target) {
  const priceBefore = FOOD_MARKET ? (k as unknown as { w: { p_food: number } }).w.p_food : 0;
  eco.advance(1);
  if (FOOD_MARKET) clearFoodPrice(eco, priceBefore);
  if (!recorded.has(eco.year)) {
    const { row, pool } = yearRecord(k, eco.year, widx, SEED);
    appendFileSync(partsPath, JSON.stringify({ row, pool }) + '\n');
  }
  if (eco.year % 5 === 0) writeFileSync(progressPath, JSON.stringify(eco.exportState()));
}
writeFileSync(outPath, JSON.stringify(eco.exportState()));
console.log(`recorded to year ${eco.year}, ${eco.population} people, in ${((Date.now() - startedAt) / 1000).toFixed(0)}s`);
