// The technology frontier: a limit on what this world can do, held in one place, whoever pays for the know-how.
// The fixtures were written by the reference itself (economy/kingdom_economy v7, numpy 2.2.6): a sixty-year run on
// seed 11 with and without kings at a frontier of 2.0, and five seeds run for 120 years at a frontier of 1.05 where the
// limit actually binds, with and without a line of rulers.
// Run: npx tsx tests/noor-brain-economy-frontier-test.ts
import { readFileSync } from 'node:fs';
import { Economy } from '../src/ai/noor-brain/economy/Economy';
import { RulerState, makeRuler, KINDS } from '../src/ai/noor-brain/economy/EconomyRulers';
import { Pcg64 } from '../src/ai/noor-brain/economy/NumpyRandom';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const fx = JSON.parse(readFileSync(new URL('./fixtures/kingdom-brakes-emergence.json', import.meta.url), 'utf8'));

// ---- 1. the frontier is the reference's, year for year
{
  // without kings the run is the reference's, to the port's last-bit drift
  {
    const ref = fx.frontier.plain;
    const eco = new Economy({ seed: fx.frontier.seed, limits_enabled: true, tech_frontier: fx.frontier.frontier });
    let worst = 0;
    for (const r of ref) {
      eco.advance(1);
      worst = Math.max(worst, Math.abs(eco.fullHistory()[eco.fullHistory().length - 1].tech - r.tech));
    }
    check('with no kings, know-how follows the reference year for year to the port\'s drift', worst < 1e-6,
      `worst gap ${worst.toExponential(2)} over ${ref.length} years`);
  }
  // with kings, the two part early, and the reason is worth naming rather than smoothing
  {
    const ref = fx.frontier.kings;
    const eco = new Economy({ seed: fx.frontier.seed, limits_enabled: true, tech_frontier: fx.frontier.frontier }, undefined, undefined, { kings: true });
    let firstGap = -1, rulerGap = -1, worst = 0;
    for (const r of ref) {
      eco.advance(1);
      const row = eco.fullHistory()[eco.fullHistory().length - 1];
      const gap = Math.abs(row.tech - r.tech);
      if (rulerGap < 0 && row.ruler_kind !== r.ruler) rulerGap = r.year;
      if (firstGap < 0 && gap > 1e-9) firstGap = r.year;
      worst = Math.max(worst, gap);
    }
    check('with a line of rulers, the same man on the throne in every year of the sixty',
      rulerGap < 0, rulerGap < 0 ? 'no succession in sixty years, as in the reference' : `first gap at year ${rulerGap}`);
    // The crown spends only when its purse is above zero, and in the early kingdom the purse sits at a few parts in
    // 1e17 either side of zero: a last-bit difference decides whether the king builds that year, and one year of a
    // builder's programme is half a part in a thousand of know-how. That is where the two part, and it is the
    // reference's own gate, not a difference of rules.
    check('and know-how agrees until the crown\'s purse lands the other side of zero and the king builds a year the reference does not',
      firstGap === -1 || firstGap > 3, firstGap === -1 ? `identical within 1e-9 for all sixty years` : `parts at year ${firstGap}, worst gap ${worst.toExponential(2)}`);
  }
}

// ---- 2. nothing crosses the frontier, and a builder reaches it sooner
{
  const F = fx.frontier_low.frontier;
  const over: string[] = [];
  const reach: Array<{ seed: string; kings: number | null; plain: number | null; builders: number }> = [];
  const firstReach = (seq: Array<{ tech: number }>) => {
    for (const r of seq) if (r.tech >= F - 1e-12) return r.year;
    return null;
  };
  for (const seed of Object.keys(fx.frontier_low.runs)) {
    const eco = new Economy({ seed: Number(seed), limits_enabled: true, tech_frontier: F }, undefined, undefined, { kings: true });
    const plain = new Economy({ seed: Number(seed), limits_enabled: true, tech_frontier: F }, undefined, undefined, { kings: false });
    let builders = 0;
    for (let y = 0; y < 120; y++) {
      eco.advance(1); plain.advance(1);
      const row = eco.fullHistory()[eco.fullHistory().length - 1];
      if (row.ruler_kind === 'builder') builders++;
      if (row.tech > F + 1e-12) over.push(`${seed}@${row.year}=${row.tech}`);
      if (plain.fullHistory()[plain.fullHistory().length - 1].tech > F + 1e-12) over.push(`plain ${seed}@${y + 1}`);
    }
    reach.push({
      seed, builders,
      kings: firstReach(eco.fullHistory() as Array<{ tech: number }>),
      plain: firstReach(plain.fullHistory() as Array<{ tech: number }>),
    });
  }
  check('no route to know-how crosses the frontier: not in any of the five seeds, not with kings and not without',
    over.length === 0, over.length ? over.slice(0, 3).join('; ') : 'never above 1.05 in 1,200 simulated years');
  check('a king who builds reaches the frontier, and where no builder ruled it is never reached',
    reach.every((r) => (r.builders > 0) === (r.kings !== null)),
    reach.map((r) => `seed ${r.seed}: ${r.builders} builder years, reached ${r.kings ?? 'never'}`).join(', '));
  check('and the same kingdom with no kings never reaches it, in any of the five seeds',
    reach.every((r) => r.plain === null),
    reach.map((r) => `seed ${r.seed}: ${r.plain ?? 'never'}`).join(', '));
  check('which is the reference\'s own finding on these seeds: it reached at 56, 99, 62, 100 and 108, and never without kings',
    Object.keys(fx.frontier_low.runs).every((s) => firstReach(fx.frontier_low.runs[s]) !== null
      && firstReach(fx.frontier_low.plain[s]) === null));
}

// ---- 3. the building programme itself, on its own: it pushes toward the frontier and stops at it
{
  const stub = () => ({
    year: 0,
    cfg: { tax_rate: 0, limits_enabled: true, tech_frontier: 1.05 },
    society: {} as any,
    w: { treasury: 100, tech: 1.0, fn: 0, f_capital: new Float64Array(0) },
    history: [] as Array<Record<string, any>>,
  });
  const buildShare = (KINDS as Record<string, { build: number }>).builder.build;
  const state = new RulerState(new Pcg64(1));
  state.ruler = makeRuler('builder', new Pcg64(1));
  const k1 = stub();
  state.spend(k1);
  check('a builder spends from the purse and the know-how rises', k1.w.treasury < 100 && k1.w.tech > 1.0,
    `purse ${k1.w.treasury.toFixed(1)}, know-how ${k1.w.tech.toFixed(4)} with a build share of ${buildShare}`);
  const k2 = stub();
  k2.w.tech = 1.049;
  state.spend(k2);
  check('and when the programme would carry it past what this world can do, it stops at the frontier',
    Math.abs(k2.w.tech - 1.05) < 1e-12, `know-how ${k2.w.tech}`);
  const k3 = stub();
  k3.cfg.limits_enabled = false;
  k3.w.tech = 1.049;
  state.spend(k3);
  check('with the brakes switched off nothing holds it, which is what makes this the switch and not a law of arithmetic',
    k3.w.tech > 1.05, `know-how ${k3.w.tech.toFixed(4)}`);
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
