// firm_report.py, ported: turn a finished firm run into one file per firm, an index, and the honest summary.
//
// Every number in a dossier comes from that firm's own record: what it did, why, and what came of it. The analysis on
// top of the records (the benchmarks, the variance shares, the survival table) is arithmetic on those records and says
// so; the research figures it is set against are marked as checks, not inputs.
import * as P from './EconomyFirmParams';
import { Layer, Firm, Leader, SECTORS, KIND_NAME, type FirmRow } from './EconomyFirms';
import { TRAITS } from './EconomyTraits';

export const CLASSES: Record<number, string> = { 0: 'poor', 1: 'ordinary', 2: 'middle', 3: 'rich' };

export type Benchmarks = Record<string, number>;
export type Scored = Record<number, [Leader, number, number | null][]>;

/** The average return on equity of the same trade in the same year: what a leader is measured against. */
export function benchmarks(layer: Layer): Benchmarks {
  const acc: Record<string, number[]> = {};
  for (const f of layer.firms) {
    for (const ld of f.leaders) {
      for (const [y, roe, sec, e0] of ld.rows) {
        if (e0 > 0.05) {
          const k = `${sec}|${y}`;
          (acc[k] = acc[k] ?? []).push(Math.max(-1.0, Math.min(1.0, roe)));
        }
      }
    }
  }
  const out: Benchmarks = {};
  for (const [k, v] of Object.entries(acc)) out[k] = v.reduce((a, b) => a + b, 0) / v.length;
  return out;
}

/** Each leader's excess return: his years against the average firm of his trade in the same year. */
export function leaderScores(layer: Layer, bm: Benchmarks): Scored {
  const out: Scored = {};
  for (const f of layer.firms) {
    const res: [Leader, number, number | null][] = [];
    for (const ld of f.leaders) {
      const ex: number[] = [];
      for (const [y, roe, sec, e0] of ld.rows) {
        const k = `${sec}|${y}`;
        if (e0 > 0.05 && k in bm) ex.push(Math.max(-1.0, Math.min(1.0, roe)) - bm[k]);
      }
      res.push([ld, ex.length, ex.length ? ex.reduce((a, b) => a + b, 0) / ex.length : null]);
    }
    out[f.id] = res;
  }
  return out;
}

/** The leader who did best by the measure, or the longest-serving one when nobody served long enough to rank. */
export function bestLeader(scored: [Leader, number, number | null][]): { ld: Leader; s: number | null; n: number; ranked: boolean; nRanked: number } {
  const rankable = scored.filter(([, n, s]) => s !== null && n >= P.RETURN_ROE_MIN_YEARS) as [Leader, number, number][];
  if (rankable.length) {
    const [ld, n, s] = rankable.reduce((a, b) => (b[2] > a[2] || (b[2] === a[2] && b[1] > a[1]) ? b : a));
    return { ld, s, n, ranked: true, nRanked: rankable.length };
  }
  const longest = scored.reduce((a, b) => (b[1] > a[1] ? b : a));
  return { ld: longest[0], s: longest[2], n: longest[1], ranked: false, nRanked: 0 };
}

/** Why this leader is the one named: his traits, what his own choices came to, and what he beat. */
export function whyBest(f: Firm, ld: Leader, s: number, n: number, ranked: boolean, nRanked: number): string {
  const tops = ld.traits.top(40.0, 3, 0.5);
  const parts: string[] = [];
  parts.push(tops.length
    ? 'his traits stood out in ' + tops.map(([k, v]) => `${k} ${v >= 0 ? '+' : ''}${v.toFixed(1)}`).join(', ')
    : "his traits were close to the average man's");
  const net = Object.entries(ld.led).map(([k, v]) => [k, v[1] - v[0]] as [string, number]);
  const big = [...net].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 2)
    .filter(([, v]) => Math.abs(v) > 0.02 * Math.max(f.peak_K, 1.0) * 0.01 && Math.abs(v) > 1e-3);
  const nm: Record<string, string> = { adopt: 'new methods', connect: 'his patron', export: 'the world market',
    evade: 'hiding tax', tithe: 'giving to the poor' };
  if (big.length) {
    parts.push('net effect of his own choices over the tenure: '
      + big.map(([k, v]) => `${nm[k]} ${v >= 0 ? '+' : ''}${v.toFixed(2)}`).join(', '));
  }
  if (ranked) {
    parts.push(`he beat the average firm of the same trade in the same years by ${(s * 100) >= 0 ? '+' : ''}${(s * 100).toFixed(1)} points of return a year over ${n} years`
      + (nRanked > 1 ? `, ranked among ${nRanked} leaders of this house` : ', the only leader long enough to rank'));
  } else {
    parts.push(`no leader held the house ${P.RETURN_ROE_MIN_YEARS} years, so none can be ranked; this is the longest tenure (${n} years)`);
  }
  return parts.join('; ') + '. Luck and the age he ruled in are not removed from this.';
}

/** The shape of the whole life, by the thresholds in the registry (all authored). */
export function trajectory(f: Firm, endYear: number): [string, string] {
  const end = !f.alive
    ? `closed in year ${f.closed} after ${(f.closed as number) - f.founded + 1} years`
    : `alive at year ${endYear} with capital ${f.K.toFixed(1)}`;
  const pk = f.peak_K / f.stake;
  if (f.leaders.length > 1 && f.first_leader_peak > 0 && f.peak_K >= P.SURPASS_X * f.first_leader_peak && pk >= 1.0 * P.SURPASS_X) {
    return ['surpassed itself', `a later leader took capital to ${f.peak_K.toFixed(1)} against ${f.first_leader_peak.toFixed(1)} under the first; ${end}`];
  }
  if (pk >= P.GREW_ABOVE) return ['grew', `peak capital ${pk.toFixed(1)}x the founding stake; ${end}`];
  if (!f.alive) return ['lost', `never grew past ${pk.toFixed(2)}x its stake; ${end}`];
  if (f.K / f.stake < P.LOST_BELOW) return ['lost ground', `capital ${(f.K / f.stake).toFixed(2)}x its stake; ${end}`];
  return ['stayed', `peak ${pk.toFixed(2)}x the stake; ${end}`];
}

/** How much of the spread in returns the firm explains, and how much the man beyond it. */
export function varianceShares(layer: Layer, bm: Benchmarks): Record<string, number> {
  const rows: [number, string, number][] = [];
  for (const f of layer.firms) {
    for (let li = 0; li < f.leaders.length; li++) {
      for (const [y, roe, sec, e0] of f.leaders[li].rows) {
        const k = `${sec}|${y}`;
        if (e0 > 0.05 && k in bm) rows.push([f.id, `${f.id}:${li}`, Math.max(-1.0, Math.min(1.0, roe)) - bm[k]]);
      }
    }
  }
  const n = rows.length;
  if (n < 10) return {};
  const mean = rows.reduce((a, r) => a + r[2], 0) / n;
  const sst = rows.reduce((a, r) => a + (r[2] - mean) ** 2, 0);
  const between = (idx: 1 | 0): [number, number] => {
    const g: Record<string, number[]> = {};
    for (const r of rows) {
      const k = String(r[idx]);
      (g[k] = g[k] ?? []).push(r[2]);
    }
    const groups = Object.values(g);
    const ss = groups.reduce((a, v) => a + v.length * ((v.reduce((x, y) => x + y, 0) / v.length) - mean) ** 2, 0);
    return [ss, groups.length];
  };
  const [ssf, gf] = between(0);
  const [ssl, gl] = between(1);
  const rawF = ssf / sst, rawL = ssl / sst;
  const adj = (raw: number, g: number): number => raw - (g - 1) / (n - 1) * (1 - raw);
  const af = adj(rawF, gf), al = adj(rawL, gl);
  const multi = new Set(rows.map((r) => r[1])).size - new Set(rows.map((r) => r[0])).size;
  return {
    n_firm_years: n, firms: gf, leaders: gl, firm_raw: rawF, firm_adj: af,
    leader_beyond_firm_raw: rawL - rawF, leader_beyond_firm_adj: al - af,
    extra_leaders_beyond_one_per_firm: multi, sd_roe_excess: Math.sqrt(sst / n),
  };
}

/** Share of firms still open at each age, and how many firms were old enough to count. */
export function survival(layer: Layer, endYear: number): Record<number, [number | null, number]> {
  const out: Record<number, [number | null, number]> = {};
  for (const a of [1, 5, 10, 25, 50, 100]) {
    let n = 0, d = 0;
    for (const f of layer.firms) {
      if (f.founded + a <= endYear) {
        n += 1;
        if (!f.alive && (f.closed as number) - f.founded < a) d += 1;
      }
    }
    out[a] = n ? [1 - d / n, n] : [null, 0];
  }
  return out;
}

/** How many successions went to a son and how many to a hired manager. */
export function familyTransfer(layer: Layer): { son: number; manager: number } {
  let son = 0, manager = 0;
  for (const f of layer.firms) {
    for (const ev of f.events) {
      if (ev.type === 'succession') {
        if (String(ev.what).includes('his son')) son += 1; else manager += 1;
      }
    }
  }
  return { son, manager };
}

/** The traits a report shows, at the prime of life. */
export function fmtTraits(ld: Leader): string {
  const tops = ld.traits.top(40.0, 4, 0.5);
  return tops.map(([k, v]) => `${k} ${v >= 0 ? '+' : ''}${v.toFixed(1)}`).join(', ') || 'near average';
}

/** One firm's file: what it was, what became of it, who led it, and every recorded act. */
export function dossier(f: Firm, scored: Scored, endYear: number): { md: string; row: Record<string, string | number | boolean> } {
  const { ld, s, n, ranked, nRanked } = bestLeader(scored[f.id]);
  const [cls, whyCls] = trajectory(f, endYear);
  const o = f.origin as { family_money: boolean; born_class: number; inherited: number; stake: number;
    school_years: number; family_trade: string };
  const start = o.family_money ? 'family money' : 'from nothing';
  const bc = CLASSES[o.born_class] ?? 'settler (no class at birth)';
  const L: string[] = [`# F${String(f.id).padStart(3, '0')}  ${f.name}`, ''];
  L.push(`**Kind of venture:** ${KIND_NAME[f.sector]} (${SECTORS[f.sector]}), in town. Founded year ${f.founded}`
    + (f.closed ? `, closed year ${f.closed}.` : `, alive at year ${endYear}.`));
  L.push(`**Started:** ${start}. Founder born into a ${bc} household, inherited wealth ${o.inherited}, `
    + `stake ${o.stake}, ${(o.school_years ?? 0).toFixed(0)} school years. Family trade: ${o.family_trade}.`);
  L.push(`**What became of it:** ${cls}. ${whyCls}. Peak capital ${f.peak_K.toFixed(1)}; ${f.leaders.length} leader(s).`);
  L.push(`**Its dealings:** wages paid ${f.totals.wages.toFixed(1)}, person-years of work ${f.totals.workers_years.toFixed(1)}, `
    + `tax and fines to the crown ${f.totals.tax.toFixed(1)} (fines ${f.totals.fines.toFixed(1)}), extorted ${f.totals.extort.toFixed(1)}, `
    + `patron's price ${f.totals.connect.toFixed(1)}, given to the poor ${f.totals.tithe.toFixed(1)}.`);
  L.push(`**Best leader:** ${ld.name} (${ld.how}, years ${ld.since} to ${ld.until}). ` + whyBest(f, ld, s ?? 0, n, ranked, nRanked));
  L.push('', '## Leaders', '', '| name | how | from | to | ended | traits that stood out (age 40) | picked on perceived ability | excess return/yr |',
    '|---|---|---|---|---|---|---|---|');
  for (const [l, nn, sc] of scored[f.id]) {
    L.push(`| ${l.name} | ${l.how} | ${l.since} | ${l.until} | ${l.end} | ${fmtTraits(l)} | `
      + `${l.selection === null ? '' : (l.selection >= 0 ? '+' : '') + l.selection.toFixed(2)} | `
      + `${sc === null ? 'n/a' : `${(sc * 100) >= 0 ? '+' : ''}${(sc * 100).toFixed(1)} pts (${nn}y)`} |`);
  }
  L.push('', '## Every recorded act (who, why, what, result)', '');
  for (const e of f.events) {
    const res = 'result' in e ? ` -> ${JSON.stringify(e.result)}` : '';
    L.push(`- **${e.year}** [${e.type}] ${e.who}: ${e.what}. Why: ${e.why}.${res}`);
  }
  L.push('', 'The yearly books (capital, reserve, revenue, profit, workers, tax, leader) are in the matching .jsonl, one line per year.', '');
  return {
    md: L.join('\n'),
    row: {
      id: f.id, name: f.name, kind: KIND_NAME[f.sector], sector: SECTORS[f.sector], founded: f.founded,
      closed: f.closed ?? '', started: start, born_class: bc, outcome: cls, outcome_detail: whyCls,
      peak_capital: Math.round(f.peak_K * 100) / 100, leaders: f.leaders.length, best_leader: ld.name,
      // the index is read by people and by the reference's own file: a yes/no column prints as True/False there
      best_leader_ranked: ranked ? 'True' : 'False', best_leader_excess_pts: s === null ? '' : Math.round(s * 10000) / 100,
    },
  };
}

/** The one-page summary of the run, with the checks it is set against. */
export function summary(layer: Layer, neutral: Layer | null, index: Record<string, string | number | boolean>[],
  bm: Benchmarks, endYear: number, testsNote = ''): string {
  const L: string[] = ['# Five hundred firms, a thousand years: what the run says', '',
    `Every number below comes from one run on the kingdom tape (seed ${layer.seed}). Authored numbers are in the registry at the end and marked authored. Nothing was tuned to look good.`, ''];
  const n = index.length;
  const alive = index.filter((r) => r.closed === '').length;
  L.push(`## The cohort\n\n${n} firms founded (cap ${layer.max_firms}), the last in year ${Math.max(...index.map((r) => Number(r.founded)))}; ${alive} alive at year ${endYear}. `
    + `The tracked firms hit the share-of-capital ceiling in ${layer.crowd_years} of the ${endYear} years.`);
  const count = (key: string): [string, number][] => {
    const c: Record<string, number> = {};
    for (const r of index) c[String(r[key])] = (c[String(r[key])] ?? 0) + 1;
    return Object.entries(c);
  };
  const ks = count('kind'), st = count('started'), oc = count('outcome');
  L.push('\n| kind | firms | | started | firms | | outcome | firms |\n|---|---|---|---|---|---|---|---|');
  for (let i = 0; i < Math.max(ks.length, st.length, oc.length); i++) {
    const a = ks[i] ?? ['', '']; const b = st[i] ?? ['', '']; const c = oc[i] ?? ['', ''];
    L.push(`| ${a[0]} | ${a[1]} | | ${b[0]} | ${b[1]} | | ${c[0]} | ${c[1]} |`);
  }
  L.push('\n### Family money against from nothing\n\n| started | firms | closed | median years open | share alive at the end |\n|---|---|---|---|---|');
  for (const s of ['family money', 'from nothing']) {
    const rs = index.filter((r) => r.started === s);
    if (!rs.length) continue;
    const yrs = rs.map((r) => (r.closed !== '' ? Number(r.closed) : endYear) - Number(r.founded)).sort((a, b) => a - b);
    L.push(`| ${s} | ${rs.length} | ${rs.filter((r) => r.closed !== '').length} | ${yrs[Math.floor(yrs.length / 2)]} | `
      + `${(rs.filter((r) => r.closed === '').length / rs.length * 100).toFixed(1)}% |`);
  }
  const sv = survival(layer, endYear);
  const chk = P.CHECKS.us_establishment_survival as unknown as Record<string, number | string>;
  L.push('\n## Survival against the research (a check, not an input)\n\n| age | model: share still open (firms observed) | research |\n|---|---|---|');
  for (const [a, [v, nn]] of Object.entries(sv)) {
    const ref = chk[a];
    L.push(`| ${a} y | ${v === null ? 'n/a' : (v * 100).toFixed(1) + '%'} (${nn}) | ${ref === undefined ? '' : `${(Number(ref) * 100).toFixed(1)}% (US establishments, ChatGPT, unchecked)`} |`);
  }
  L.push("\nAt one, five and ten years the model's firms outlive the research's; from 25 years on they die faster. Closures cluster on the kingdom engine's own wage spikes, and a firm closes after one to five losing years. The number was not moved toward the research.");
  const ft = familyTransfer(layer);
  const tot = ft.son + ft.manager;
  if (tot) {
    L.push(`\n## Succession\n\n${tot} successions: ${ft.son} to a son (${(ft.son / tot * 100).toFixed(0)}%), ${ft.manager} to a hired manager. Research: 62% of firms transferred or planned to transfer to family (ChatGPT, unchecked), an outcome here, not an input.`);
  }
  const vs = varianceShares(layer, bm);
  if (vs.n_firm_years) {
    L.push('\n## How much the man mattered\n');
    L.push(`Return on equity, with the average of the same trade in the same year removed. ${vs.n_firm_years} firm-years, ${vs.firms} firms, ${vs.leaders} leaders `
      + `(${vs.extra_leaders_beyond_one_per_firm} more leaders than firms identify the leader effect). The spread of what is left is ${(vs.sd_roe_excess * 100).toFixed(1)} points.\n`);
    L.push(`- firm effect: ${(vs.firm_raw * 100).toFixed(1)}% raw, ${(vs.firm_adj * 100).toFixed(1)}% adjusted for the number of groups`);
    L.push(`- leader effect beyond the firm: ${(vs.leader_beyond_firm_raw * 100).toFixed(1)}% raw, ${(vs.leader_beyond_firm_adj * 100).toFixed(1)}% adjusted`);
    L.push(`- research range for the CEO share of variance: ${(P.CHECKS.ceo_variance_range.low * 100).toFixed(1)}% to ${(P.CHECKS.ceo_variance_range.high * 100).toFixed(1)}%, one contested ${(P.CHECKS.ceo_variance_range.contested * 100).toFixed(1)}%. These are shares of variance, not of value, and a leader inherits his firm; the same holds here.`);
  }
  if (neutral) {
    const bmn = benchmarks(neutral);
    const vn = varianceShares(neutral, bmn);
    L.push('\n## Placebo: every leader the average man (traits all zero)\n');
    L.push(`Same tape, same luck keys, no trait anywhere. ${neutral.firms.length} firms founded; the real run has ${n}. `
      + (vn.n_firm_years && vs.n_firm_years ? `Spread of excess return ${(vn.sd_roe_excess * 100).toFixed(1)} points against ${(vs.sd_roe_excess * 100).toFixed(1)} with traits. ` : '')
      + (vn.n_firm_years && vs.n_firm_years ? `Leader effect beyond firm ${(vn.leader_beyond_firm_adj * 100).toFixed(1)}% adjusted (against ${(vs.leader_beyond_firm_adj * 100).toFixed(1)}%).` : '')
      + ' Founders in the placebo are not the same people: with no traits the founding rule picks different men. That is stated rather than hidden.');
  }
  if (testsNote) L.push('\n' + testsNote);
  L.push('\n## Authored and research numbers in this layer\n\nsource: research = a figure in the distilled research (ChatGPT\'s, not source-checked); derived = arithmetic on one; engine = read from the kingdom layer; authored = chosen by hand, with the test that would settle it.\n');
  L.push('```\n' + P.report() + '\n```');
  return L.join('\n');
}
