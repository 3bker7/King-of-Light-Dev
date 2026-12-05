// Running the five hundred firms on this repo's own recorded kingdom, rather than the reference's.
//
// The tape is recorded in chunks (tests/noor-brain-economy-firms-tape.ts) into a file of one JSON line per year, and
// this assembles it into a tape and runs the firm layer over it. The engine's own numbers (entry cost, salvage, fire
// chance, and so on) are read from the kingdom snapshot the recorder left beside the parts, so the firms meet the same
// world the kingdom ran.
//
// Run: npx tsx tests/noor-brain-economy-firms-tape-run.ts /tmp/tape-parts.jsonl /tmp/eco620.json.progress /tmp/our-run
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { Economy } from '../src/ai/noor-brain/economy/Economy';
import { Layer, type Tape, type TapeRow, type Candidate, type TapeEngine } from '../src/ai/noor-brain/economy/EconomyFirms';
import { benchmarks, leaderScores, dossier, summary, survival, familyTransfer, varianceShares } from '../src/ai/noor-brain/economy/EconomyFirmReport';

const [, , partsPath, snapPath, outDir] = process.argv;
const SEED = 20261205;
const byYear = new Map<number, { row: TapeRow; pool: Candidate[] }>();
for (const line of readFileSync(partsPath, 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const rec = JSON.parse(line) as { row: TapeRow; pool: Candidate[] };
  byYear.set(rec.row.year, rec);
}
const years = [...byYear.keys()].sort((a, b) => a - b);
const rows = years.map((y) => byYear.get(y)!.row);
const pools = years.map((y) => byYear.get(y)!.pool);

const eco = Economy.fromState(JSON.parse(readFileSync(snapPath, 'utf8')));
const cfg = (eco as unknown as { k: { cfg: Record<string, number> } }).k.cfg;
const engine: TapeEngine = {
  entry_min_saving: cfg.entry_min_saving, firm_entry_cost: cfg.firm_entry_cost, firm_alpha: cfg.firm_alpha,
  labor_per_capital: cfg.firm_labor_per_capital, firm_exit_loss_years: cfg.firm_exit_loss_years,
  firm_salvage: cfg.firm_salvage, reinvest_share: cfg.reinvest_share, fire_prob: cfg.fire_prob,
  fire_loss_share: cfg.fire_loss_share, trade_loss_prob: cfg.trade_loss_prob, trade_loss_share: cfg.trade_loss_share,
  base_mortality: cfg.base_mortality, mortality_age_slope: cfg.mortality_age_slope,
  epidemic_mortality: cfg.epidemic_mortality, adult_age: cfg.adult_age, marriage_rate: cfg.marriage_rate,
};
const tape: Tape = { seed: SEED, years: rows.length, rows, pools, engine };
const END = tape.years;
const t0 = Date.now();
const real = new Layer(tape).run();
const neutral = new Layer(tape, { neutral: true }).run();
const bm = benchmarks(real);
const scored = leaderScores(real, bm);
const index = real.firms.map((f) => dossier(f, scored, END).row);
const sv = survival(real, END);
const vs = varianceShares(real, bm);
const ft = familyTransfer(real);
mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + '/OURS.md', summary(real, neutral, index, bm, END,
  'This run is on this repo\'s own recorded kingdom, not the reference\'s tape.'));
const hdr = Object.keys(index[0] ?? {});
writeFileSync(outDir + '/firms_index_ours.csv', [hdr.join(','), ...index.map((r) => hdr.map((k) => String(r[k])).join(','))].join('\n') + '\n');
console.log(`tape: ${years.length} years (${years[0]}..${years[years.length - 1]}), ${rows[rows.length - 1].pop} people at the end`);
console.log(`firms ${index.length}, last founded ${Math.max(...index.map((r) => Number(r.founded)))}, crowd years ${real.crowd_years}`);
console.log('survival', JSON.stringify(sv));
console.log('family', JSON.stringify(ft), 'variance', JSON.stringify(vs));
const alive = index.filter((r) => r.closed === '').length;
console.log(`alive at the end ${alive}, from nothing ${index.filter((r) => r.started === 'from nothing').length}`);
console.log(`in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
