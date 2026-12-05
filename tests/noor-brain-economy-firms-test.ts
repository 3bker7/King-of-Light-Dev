// The firm layer, checked two ways: against the properties the layer must hold whatever the world does, and against the
// reference's own thousand-year run on the same recorded world.
//
// The world is the reference's own tape (tests/fixtures/kingdom-tape-b3.json.gz): a thousand years of the kingdom on the
// B3 soil settings, with the townsmen who could have opened a workshop in each of them. The index beside it
// (tests/fixtures/kingdom-firms-index-b3.csv) is the reference's own output for that tape, so "the same numbers" here
// means the same file, row for row, not a resemblance.
//
// Run: npx tsx tests/noor-brain-economy-firms-test.ts
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import {
  Layer, Firm, Leader, type Tape,
} from '../src/ai/noor-brain/economy/EconomyFirms';
import { TRAITS, Traits, zeroTraits, type TraitScores } from '../src/ai/noor-brain/economy/EconomyTraits';
import { benchmarks, leaderScores, dossier, summary, survival, familyTransfer, varianceShares } from '../src/ai/noor-brain/economy/EconomyFirmReport';
import * as P from '../src/ai/noor-brain/economy/EconomyFirmParams';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const tape: Tape = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/kingdom-tape-b3.json.gz', import.meta.url))).toString());
const END = tape.years;

/** One firm, one seat: opened in year y0 with fixed numbers; only the leader's traits are given. */
function twin(zOver: Partial<TraitScores>, opts: { y0?: number; years?: number; sector?: number; key?: string } = {}): Firm {
  const y0 = opts.y0 ?? 60, years = opts.years ?? 120, sector = opts.sector ?? 1, key = opts.key ?? 'T';
  const L = new Layer(tape);
  const W = L.row(y0);
  const z = { ...zeroTraits(), ...zOver };
  const o = { key: 'twin', birth_year: y0 - 35, school_years: 2.0 };
  const ld = new Leader('Twin', new Traits(z, o), y0 - 35, y0, 'founder');
  const know = W.tech * 0.9;
  const f = new Firm(1, 'Twin', sector, y0, {}, 20.0, 20.0, 2.0, know, know, ld, key);
  L.firms.push(f);
  for (let y = y0; y <= Math.min(y0 + years, L.rows.length); y++) if (f.alive) L.step(f, y, L.row(y));
  return f;
}
const sig = (f: Firm): string => JSON.stringify(f.events.filter((e) => ['decision', 'closing', 'succession'].includes(e.type))
  .map((e) => [e.year, e.type, e.what]));

// ---- 1. the same man in the same seat meets the same fate: no draw at decision time
{
  const a = twin({}), b = twin({});
  check('same traits, same seat, same luck: identical history', JSON.stringify(a.events) === JSON.stringify(b.events)
    && JSON.stringify(a.rows) === JSON.stringify(b.rows));
  const hi = twin({ ...Object.fromEntries(TRAITS.filter((t) => t !== 'ability').map((t) => [t, 1.5])), neuroticism: -1.5 } as Partial<TraitScores>);
  const lo = twin({ ...Object.fromEntries(TRAITS.filter((t) => t !== 'ability').map((t) => [t, -1.5])), neuroticism: 1.5 } as Partial<TraitScores>);
  check('opposite men in one seat decide differently', sig(hi) !== sig(lo),
    `${JSON.parse(sig(hi)).length} against ${JSON.parse(sig(lo)).length} recorded decisions`);
  check('their books differ', JSON.stringify(hi.rows) !== JSON.stringify(lo.rows));
  // which single trait moves which decision, reported rather than asserted for every trait
  const base = sig(twin({}));
  const moves: Record<string, string[]> = {};
  for (const t of TRAITS) {
    if (t === 'ability') continue;
    for (const s of [1.5, -1.5]) if (sig(twin({ [t]: s } as Partial<TraitScores>)) !== base) (moves[t] = moves[t] ?? []).push(`${s > 0 ? '+' : ''}${s.toFixed(1)}`);
  }
  const silent = TRAITS.filter((t) => t !== 'ability' && !moves[t]);
  check('every trait that changes nothing is named', true,
    'moves a decision or a book: ' + Object.entries(moves).map(([k, v]) => `${k} (${v.join('/')})`).join(', ')
    + '; silent in this seat over 120 years: ' + (silent.join(', ') || 'none'));
  check('most traits move something in the same seat', Object.keys(moves).length >= 8,
    `${Object.keys(moves).length} of ${TRAITS.length - 1}`);
}

// ---- 2. the full run on the reference's own world
const real = new Layer(tape).run();
const digest = (L: Layer): string => JSON.stringify(L.firms.map((f) => [f.events, f.rows])).length + ':'
  + JSON.stringify(L.firms.map((f) => [f.events, f.rows])).slice(0, 4000);
{
  const bad = real.firms.flatMap((f) => f.rows.filter((r) => r.know > 1.0 + 1e-9).map((r) => [f.id, r.year]));
  check('firm know-how never above the kingdom\'s tech (the frontier holds on every firm-year)', bad.length === 0,
    `${real.firms.reduce((a, f) => a + f.rows.length, 0)} firm-years checked`);
  let worst = 0;
  for (const f of real.firms) {
    const now = f.K + f.R;
    const rhs = f.stake + f.flows.pi - f.flows.draw - f.flows.loss - f.flows.levy - f.flows.adopt - f.flows.payout - f.flows.writeoff;
    worst = Math.max(worst, Math.abs(now - rhs));
  }
  check('every firm\'s books close: equity = stake + profit - draws - losses - levies - adoption costs - payout',
    worst < 1e-6, `worst gap ${worst.toExponential(1)}`);
  const miss = real.firms.filter((f) => !f.events.length || f.events[0].type !== 'founding'
    || (!f.alive && f.events[f.events.length - 1].type !== 'closing'));
  check('every firm\'s file runs from founding to closing or the end', miss.length === 0, `${real.firms.length} firms`);
  const incomplete = real.firms.flatMap((f) => f.events.filter((e) => !(e.who && e.why && e.what)).map((e) => [f.id, e.type]));
  check('every recorded act names who, why and what', incomplete.length === 0,
    `${real.firms.reduce((a, f) => a + f.events.length, 0)} acts`);
  check('never more than the cap of firms', real.firms.length <= P.MAX_FIRMS, `${real.firms.length} founded`);
  check('the run is deterministic', digest(real) === digest(new Layer(tape).run()));
  const neutral = new Layer(tape, { neutral: true }).run();
  const worstNeutral = Math.max(...neutral.firms.flatMap((f) => f.leaders.flatMap((l) => TRAITS.map((t) => Math.abs(l.traits.z[t])))));
  check('placebo: every leader is the average man', worstNeutral === 0);
}

// ---- 3. the reference's own numbers, on the reference's own world
{
  const lastFounded = Math.max(...real.firms.map((f) => f.founded));
  check('reached the five hundred firms asked for, and the reference\'s last founding year',
    real.firms.length === 500 && lastFounded === 591, `${real.firms.length} founded, last in year ${lastFounded}`);
  const sv = survival(real, END);
  const want: Record<number, number> = { 1: 0.964, 5: 0.726, 10: 0.530, 25: 0.106, 50: 0.018, 100: 0.0 };
  const worstS = Math.max(...Object.entries(want).map(([a, v]) => Math.abs((sv[Number(a)][0] ?? -1) - v)));
  check('survival matches the reference\'s own table at every age it printed', worstS < 5e-4,
    Object.entries(want).map(([a, v]) => `${a}y ${(((sv[Number(a)][0] ?? 0)) * 100).toFixed(1)}%`).join(', '));
  const ft = familyTransfer(real);
  check('successions match: the same number, and the same share to a son', ft.son + ft.manager === 229 && ft.son === 77,
    `${ft.son + ft.manager} successions, ${ft.son} to a son`);
  check('the share-of-capital ceiling bound in the reference\'s own number of years', real.crowd_years === 248, `${real.crowd_years} years`);

  const bm = benchmarks(real);
  const scored = leaderScores(real, bm);
  const index = real.firms.map((f) => dossier(f, scored, END).row);
  const count = (k: string): Record<string, number> => index.reduce((a: Record<string, number>, r) => {
    a[String(r[k])] = (a[String(r[k])] ?? 0) + 1; return a; }, {});
  const kinds = count('kind'), started = count('started'), outcome = count('outcome');
  check('the mix of ventures matches: 100 workshops, 385 trading houses, 15 service houses',
    kinds.workshop === 100 && kinds['trading house'] === 385 && kinds['service house'] === 15, JSON.stringify(kinds));
  check('the same founders started with family money and from nothing', started['from nothing'] === 215 && started['family money'] === 285,
    JSON.stringify(started));
  check('the same outcomes: 260 lost, 165 grew, 75 surpassed themselves',
    outcome.lost === 260 && outcome.grew === 165 && outcome['surpassed itself'] === 75, JSON.stringify(outcome));
  const big = index.reduce((a, b) => (Number(b.peak_capital) > Number(a.peak_capital) ? b : a));
  check('the same biggest house: F352, peak capital 17,213', Number(big.id) === 352 && Math.abs(Number(big.peak_capital) - 17213.11) < 0.01,
    `F${big.id} at ${big.peak_capital}, best leader ${big.best_leader} at ${big.best_leader_excess_pts} points`);

  // the reference's own index file, row for row
  const ref = readFileSync(new URL('./fixtures/kingdom-firms-index-b3.csv', import.meta.url), 'utf8').trim().split('\n');
  const cols = ref[0].replace(/\r/g, '').split(',');
  const parse = (lineRaw: string): string[] => {
    const line = lineRaw.replace(/\r/g, '');
    const out: string[] = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch;
    }
    out.push(cur); return out;
  };
  let differ = 0; let firstDiff = '';
  for (let i = 1; i < ref.length; i++) {
    const want_ = parse(ref[i]);
    const got = index[i - 1];
    for (let c = 0; c < cols.length; c++) {
      const mine = String(got[cols[c]]);
      const theirs = want_[c];
      const same = mine === theirs || (theirs !== '' && mine !== '' && Number(mine) === Number(theirs));
      if (!same) { differ += 1; if (!firstDiff) firstDiff = `row ${i} ${cols[c]}: ${mine} against ${theirs}`; }
    }
  }
  check('the index matches the reference\'s own file cell for cell: all 500 firms, every column', differ === 0,
    differ ? `${differ} cells differ, first ${firstDiff}` : `${ref.length - 1} rows, ${cols.length} columns`);

  const vs = varianceShares(real, bm);
  check('the man\'s share of the spread matches the reference\'s: 37.8% firm, 9.8% leader beyond the firm',
    Math.abs(vs.firm_adj - 0.378) < 0.002 && Math.abs(vs.leader_beyond_firm_adj - 0.098) < 0.002,
    `${(vs.firm_adj * 100).toFixed(1)}% and ${(vs.leader_beyond_firm_adj * 100).toFixed(1)}%, ${vs.n_firm_years} firm-years`);
}

// ---- 4. the dossiers, written out and read back
{
  const bm = benchmarks(real);
  const scored = leaderScores(real, bm);
  const dir = '/tmp/noor-firms-test';
  mkdirSync(dir + '/firms', { recursive: true });
  let bad = 0;
  for (const f of real.firms) {
    const { md } = dossier(f, scored, END);
    const base = `${dir}/firms/F${String(f.id).padStart(3, '0')}`;
    writeFileSync(base + '.md', md);
    const lines: string[] = [];
    for (const e of f.events) lines.push(JSON.stringify({ record: 'event', ...e }));
    for (const r of f.rows) lines.push(JSON.stringify({ record: 'year', ...r }));
    writeFileSync(base + '.jsonl', lines.join('\n') + '\n');
    if (!md.includes('## Leaders') || !md.includes('## Every recorded act') || !md.includes(f.name)) bad += 1;
  }
  const index = real.firms.map((f) => dossier(f, scored, END).row);
  writeFileSync(dir + '/FIRMS.md', summary(real, new Layer(tape, { neutral: true }).run(), index, bm, END));
  check('every firm has a file with its leaders, its acts and its name in it', bad === 0, `${real.firms.length} files in ${dir}`);
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
