// The thousand-year table, produced from the repo, in chunks that can be resumed.
//
//   npx tsx tests/noor-brain-economy-thousand-years.ts 300 none /tmp/state-300.json /tmp/table.jsonl
//   npx tsx tests/noor-brain-economy-thousand-years.ts 550 /tmp/state-300.json /tmp/state-550.json /tmp/table.jsonl
//   ... and so on, as far as you want to go.
//
// Arguments: the year to run to, the snapshot to resume from ("none" to start fresh), where to write the next snapshot,
// and a file to append samples to (one JSON line every fifty years). The kingdom is seed 20261205 with the brakes on,
// emergence on and the line of rulers on, which is the reference's own long-run configuration.
//
// Resuming is exact: the snapshot carries the people, the firms, the crown's purse, the ground's fertility, the two
// emergent stocks, the line of rulers with its own generator, and the generator itself. The reference's own snapshot
// carries the people, the firms and the generator but not the line of rulers, the emergent stocks or the soil, so a
// resumed run there would come back with a different king and a fresh kingdom; this one does not.
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { Economy } from '../src/ai/noor-brain/economy/Economy';

const [, , targetArg, inPath, outPath, samplesPath] = process.argv;
const target = Number(targetArg);
if (!Number.isFinite(target) || !outPath || !samplesPath) {
  console.error('usage: noor-brain-economy-thousand-years.ts <year-to-run-to> <snapshot|none> <next-snapshot> <samples.jsonl>');
  process.exit(2);
}
const eco = inPath && inPath !== 'none'
  ? Economy.fromState(JSON.parse(readFileSync(inPath, 'utf8')))
  : new Economy({ seed: 20261205, limits_enabled: true }, undefined, undefined, { kings: true, emergence: true });
const startedAt = Date.now();
while (eco.year < target) {
  eco.advance(1);
  if (eco.year % 50 === 0) {
    const r = eco.fullHistory()[eco.fullHistory().length - 1];
    appendFileSync(samplesPath, JSON.stringify({
      year: eco.year, pop: r.pop, poor: +r.share_poor.toFixed(3), middle: +r.share_middle.toFixed(3),
      rich: +r.share_rich.toFixed(3), median: +r.median_ratio.toFixed(2), soil: +eco.soil().toFixed(2),
      land: +(r.land_owned / eco.arableTotal()).toFixed(2), tech: +r.tech.toFixed(2),
    }) + '\n');
  }
}
writeFileSync(outPath, JSON.stringify(eco.exportState()));
console.log(`reached year ${eco.year}, ${eco.population} people, in ${((Date.now() - startedAt) / 1000).toFixed(0)}s`);
