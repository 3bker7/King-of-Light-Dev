// Culture and schooling appearing on their own, checked against the reference's own run.
// The fixture was written by the reference itself (economy/kingdom_economy v4, numpy 2.2.6): 120 years on seed
// 20261205 with emergence on, every year's population, the two stocks, the share of adults who went to school, the
// workshops, the living standard, the town share, and the children in school that year.
// Run: npx tsx tests/noor-brain-economy-emergence-test.ts
import { readFileSync } from 'node:fs';
import { Economy } from '../src/ai/noor-brain/economy/Economy';
import { defaultEmergence } from '../src/ai/noor-brain/economy/EconomyEmergence';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const rel = (a: number, b: number) => (a === b ? 0 : (a === 0 ? Infinity : Math.abs((b - a) / a)));
const fx = JSON.parse(readFileSync(new URL('./fixtures/kingdom-brakes-emergence.json', import.meta.url), 'utf8'));

// ---- 1. the two stocks, year for year, against the reference
{
  const eco = new Economy({ seed: fx.emergence.seed }, undefined, undefined, { emergence: true });
  let worstNorms = 0, worstSchooling = 0, worstPop = 0, worstShare = 0, worstMedian = 0, worstFirms = 0, worstUrban = 0;
  for (const ref of fx.emergence.rows) {
    eco.advance(1);
    const r = eco.fullHistory()[eco.fullHistory().length - 1];
    const st = eco.emergence()!;
    worstNorms = Math.max(worstNorms, Math.abs(st.norms - ref.norms));
    worstSchooling = Math.max(worstSchooling, Math.abs(st.schooling - ref.schooling));
    if (r.pop !== ref.pop) worstPop = Math.max(worstPop, Math.abs(r.pop - ref.pop));
    worstShare = Math.max(worstShare, rel(ref.school_share, r.share_schooled));
    worstMedian = Math.max(worstMedian, rel(ref.median, r.median_ratio));
    if (r.firms !== ref.firms) worstFirms = Math.max(worstFirms, Math.abs(r.firms - ref.firms));
    worstUrban = Math.max(worstUrban, Math.abs(ref.urban - r.urban_share));
  }
  check('market norms follow the reference year for year', worstNorms < 1e-12, `worst gap ${worstNorms.toExponential(2)}`);
  check('and so does schooling', worstSchooling < 1e-12, `worst gap ${worstSchooling.toExponential(2)}`);
  check('the same people every year', worstPop <= 0, `worst gap ${worstPop}`);
  check('the same workshops', worstFirms === 0, `worst gap ${worstFirms}`);
  check('the same share of adults who ever went to school, and the same living standard, to the port\'s known drift',
    worstShare < 1e-4 && worstMedian < 1e-4, `share ${worstShare.toExponential(2)}, median ${worstMedian.toExponential(2)}`);
  check('and the same share of the kingdom living in towns', worstUrban < 1e-3, `worst gap ${worstUrban.toExponential(2)}`);
}

// ---- 2. when each appeared, and on what evidence
{
  const eco = new Economy({ seed: fx.emergence.seed }, undefined, undefined, { emergence: true });
  eco.advance(120);
  const st = eco.emergence()!;
  const want = fx.emergence.appeared;
  check('culture appears in the same year as the reference', st.appeared.culture?.year === want.culture.year,
    `${st.appeared.culture?.year} against ${want.culture.year}`);
  check('and schooling appears in the same year', st.appeared.education?.year === want.education.year,
    `${st.appeared.education?.year} against ${want.education.year}`);
  const c = st.appeared.culture!;
  check('the appearance carries the state of the world just before it, so it can be checked rather than believed',
    Array.isArray(c.before) && c.before.length > 0 && typeof c.at.pop === 'number' && typeof c.at.urban === 'number',
    `${c.before.length} years before, ${c.at.pop} people, ${(c.at.urban * 100).toFixed(1)}% in towns`);
  check('and the world really was big enough and town enough on that day: the floor is met, not passed by chance',
    c.at.pop >= defaultEmergence().culture_pop_floor && c.at.urban >= defaultEmergence().culture_urban_floor,
    `${c.at.pop} people against a floor of ${defaultEmergence().culture_pop_floor}`);
}

// ---- 3. the floors are authored, and the code says so where someone will read it
{
  const e = defaultEmergence();
  // the reference's own defaults, carried unchanged: these are hand-set numbers, not findings
  const authored: Array<[string, number | boolean, number | boolean]> = [
    ['culture_pop_floor', e.culture_pop_floor, 150], ['culture_urban_floor', e.culture_urban_floor, 0.05],
    ['culture_contact_rate', e.culture_contact_rate, 0.45], ['culture_decay', e.culture_decay, 0.03],
    ['school_pop_floor', e.school_pop_floor, 300], ['school_urban_floor', e.school_urban_floor, 0.06],
    ['school_income_floor', e.school_income_floor, 1.5], ['school_growth', e.school_growth, 0.30],
    ['school_seed', e.school_seed, 0.03], ['school_cost_high', e.school_cost_high, 0.30],
    ['school_cost_low', e.school_cost_low, 0.10], ['school_threshold_high', e.school_threshold_high, 3.2],
    ['school_threshold_low', e.school_threshold_low, 0.8], ['school_gain_low', e.school_gain_low, 0.035],
    ['school_gain_high', e.school_gain_high, 0.075], ['school_crown_share', e.school_crown_share, 0.55],
  ];
  const wrong = authored.filter(([, got, want]) => got !== want).map(([name, got, want]) => `${name} ${got} not ${want}`);
  check('every floor and rate is the reference\'s own authored number, unchanged', wrong.length === 0, wrong.join('; '));
  const src = readFileSync(new URL('../src/ai/noor-brain/economy/EconomyEmergence.ts', import.meta.url), 'utf8');
  check('and the code says, at the rules and at the numbers, that they are authored rather than measured',
    /EVERY NUMBER IN `Emergence` IS AUTHORED/.test(src) && /authored/i.test(src));
}

// ---- 4. the seams: what appears actually reaches the kingdom, and nothing appears when it is switched off
{
  const eco = new Economy({ seed: 20261205 }, undefined, undefined, { emergence: true });
  eco.advance(120);
  const soc = eco.society;
  check('what appeared reaches the kingdom through the seams: a market culture and a habit of schooling',
    soc.culture.trust_strangers > 0.45 && soc.culture.schooling_norm > 1.0 && soc.education.enabled === true,
    `trust ${soc.culture.trust_strangers.toFixed(2)}, schooling norm ${soc.culture.schooling_norm.toFixed(2)}`);
  const plain = new Economy({ seed: 20261205 });
  plain.advance(120);
  // the education seam is open by default in the reference (a school that costs nothing), so what must stay untouched
  // is the neutral setting itself: no crown share, no paid-by switch, no culture shift
  check('a kingdom without emergence keeps every seam neutral and both stocks at zero',
    plain.emergence() === null && plain.society.culture.trust_strangers === 1.0
    && plain.society.education.paid_by === 'household' && plain.society.education.crown_share === 0);
  check('and its year row reads zero for both stocks', plain.fullHistory()[119].norms === 0 && plain.fullHistory()[119].schooling === 0);
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
