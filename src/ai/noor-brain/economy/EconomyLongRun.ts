/**
 * EconomyLongRun.ts - the long run: does the model still mean anything a thousand years out? NEW FILE.
 *
 * A faithful port of economy/kingdom_economy/longrun.py (release v4). It runs the kingdom year by year, samples the
 * state every so many years, and stops when the population passes a ceiling the model cannot carry: past that point
 * the numbers stop describing anything, and continuing would be arithmetic dressed up as a finding.
 *
 * The reference's own driver has no switch for the world's brakes, so the write-up beside it (out/LONG_RUN.md) was
 * produced with the brakes on by hand. This one takes `limits` as an option, because a long run is exactly the case
 * where the difference between brakes off and brakes on matters: without them, technology compounds with nothing to
 * slow it, people multiply, and the kingdom reaches the land limit in about 350 years. That option is the port's one
 * addition; every number, sample interval and stop rule is the reference's.
 *
 * What the reference's long run found, and what this must keep saying: with the brakes on, the kingdom collapses into
 * hunger between year 375 and 400 (soil down to 0.05, food at its ceiling, nine in ten people below a basket) and then
 * the population keeps growing anyway. That is a defect in the demographic response to hunger, written down in the
 * reference's own write-up rather than tuned away, and the hunger response in the engine is marked under revision
 * because of it. Do not read a long run's later years as a prediction.
 */

import { Economy, type EconomyOptions } from './Economy';
import type { Reign } from './EconomyRulers';

export interface LongRunOptions {
  years?: number;
  seed?: number;
  kings?: boolean;
  emergence?: boolean;
  /** stop once the population passes this: the land is finite and the model cannot honestly describe more */
  cap?: number;
  /** sample every this many years, plus year one */
  every?: number;
  /** the birth ceiling: 0 means off, and off is the default */
  ceiling?: number;
  /** the world's own brakes: famine, crowding, tired land, a technology frontier. Off by default. */
  limits?: boolean;
}

/** One sampled year, rounded the way the reference rounds it for reading. */
export interface LongRunSample {
  year: number;
  pop: number;
  poor: number;
  ordinary: number;
  middle: number;
  rich: number;
  median: number;
  gini: number;
  top10: number;
  land: number;
  land_share: number;
  firms: number;
  tech: number;
  treasury: number;
  urban: number;
  food_price: number;
  school_share: number;
  ruler: string;
  kind: string;
  soil: number;
}

export interface LongRunStop { year: number; population: number; why: string }

export interface LongRunResult {
  mode: 'line' | 'single';
  seed: number;
  years_run: number;
  stopped: LongRunStop | null;
  emergence: Record<string, unknown> | null;
  samples: LongRunSample[];
  reigns: Reign[];
}

const r2 = (x: number): number => Math.round(x * 100) / 100;
const r3 = (x: number): number => Math.round(x * 1000) / 1000;

/**
 * runLong: the reference's run(), with the brakes switch added. `mode` is "line" with kings and "single" without, the
 * same two words the reference uses.
 */
export function runLong(opts: LongRunOptions = {}): LongRunResult {
  const years = opts.years ?? 1000;
  const seed = opts.seed ?? 20261205;
  const kings = opts.kings ?? true;
  const emergence = opts.emergence ?? true;
  const cap = opts.cap ?? 200000;
  const every = opts.every ?? 25;
  const ceiling = opts.ceiling ?? 0;
  const limits = opts.limits ?? false;
  const eco = new Economy(
    { seed, population_ceiling: ceiling, limits_enabled: limits },
    undefined, undefined,
    { kings, emergence } as EconomyOptions,
  );
  const samples: LongRunSample[] = [];
  let stopped: LongRunStop | null = null;
  for (let y = 1; y <= years; y++) {
    eco.advance(1);
    if (y % every === 0 || y === 1) {
      const r = eco.fullHistory()[eco.fullHistory().length - 1];
      samples.push({
        year: y, pop: eco.population,
        poor: r2(r.share_poor), ordinary: r2(r.share_ordinary), middle: r2(r.share_middle), rich: r2(r.share_rich),
        median: r3(r.median_ratio), gini: r3(r.gini_wealth), top10: r3(r.top10_wealth),
        land: Math.trunc(r.land_owned), land_share: r3(r.land_owned / eco.arableTotal()),
        firms: Math.trunc(r.firms), tech: r2(r.tech),
        treasury: Math.round(r.treasury), urban: r3(r.urban_share), food_price: r2(r.food_price),
        school_share: r3(r.share_schooled),
        ruler: r.ruler, kind: r.ruler_kind,
        soil: r3(eco.soil()),
      });
    }
    if (eco.population > cap) {
      stopped = { year: y, population: eco.population, why: `population passed the ${cap.toLocaleString('en-US')} ceiling this model can carry` };
      break;
    }
  }
  const k = eco.kings(kings);
  return {
    mode: kings ? 'line' : 'single',
    seed,
    years_run: eco.year,
    stopped,
    emergence: emergence ? (k ? eco.emergence()?.appeared ?? {} : eco.emergence()?.appeared ?? {}) : null,
    samples,
    reigns: kings ? (k ? k.reigns : []) : [],
  };
}

/** The table the reference prints, so a long run can be read from a terminal. */
export function formatLongRun(res: LongRunResult): string {
  const out: string[] = [];
  out.push(`${res.mode} seed=${res.seed} ran ${res.years_run} years`);
  if (res.stopped) out.push(`stopped: year ${res.stopped.year}, ${res.stopped.population} people - ${res.stopped.why}`);
  out.push('   yr     pop  poor   ord   mid  rich median  gini  land%  firms  tech  food school  soil king');
  for (const s of res.samples) {
    out.push(
      `${String(s.year).padStart(5)} ${String(s.pop).padStart(7)} ${s.poor.toFixed(1).padStart(5)} `
      + `${s.ordinary.toFixed(1).padStart(5)} ${s.middle.toFixed(1).padStart(5)} ${s.rich.toFixed(1).padStart(5)} `
      + `${s.median.toFixed(2).padStart(6)} ${s.gini.toFixed(3).padStart(5)} ${(s.land_share * 100).toFixed(0).padStart(5)} `
      + `${String(s.firms).padStart(6)} ${s.tech.toFixed(1).padStart(5)} ${s.food_price.toFixed(2).padStart(5)} `
      + `${s.school_share.toFixed(2).padStart(6)} ${s.soil.toFixed(2).padStart(5)} ${s.kind}`,
    );
  }
  if (res.reigns.length) {
    const kinds: Record<string, number> = {}, heirs: Record<string, number> = {};
    for (const r of res.reigns) { kinds[r.kind] = (kinds[r.kind] ?? 0) + 1; heirs[r.heir] = (heirs[r.heir] ?? 0) + 1; }
    out.push('');
    out.push(`${res.reigns.length} reigns`);
    out.push(`kinds ${JSON.stringify(kinds)} heirs ${JSON.stringify(heirs)}`);
  }
  if (res.emergence) {
    const appeared = Object.entries(res.emergence).map(([k, v]) => `${k} in year ${(v as { year: number }).year}`);
    out.push(`appeared: ${appeared.join(', ') || 'nothing'}`);
  }
  return out.join('\n');
}
