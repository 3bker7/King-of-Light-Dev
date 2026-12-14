// The ruler's rate on the bases that exist: the ground, the heads, the harvest, and never more than the purse.
//
// Run: npx tsx tests/noor-brain-ruler-tax-bases-test.ts
import { collectFromBases, LAND_SHARE, HEAD_SHARE, STORE_SHARE } from '../src/ai/noor-brain/economy/EconomyRulerTaxBases';

let pass = 0; let fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const H = (rows: any[]) => ({
  m: rows.length,
  ae: rows.map((r) => r.ae ?? 1), n_adults: rows.map((r) => r.adults ?? 1), land: rows.map((r) => r.land ?? 0),
  cash: rows.map((r) => r.cash ?? 100), head: rows.map((_, i) => i), harvestValue: rows.map((r) => r.harvest ?? 0),
});
const OPTS = { landPrice: 10, basket: 1 };

// ── 1. Each base carries its own weight of the ruler's rate ────────────────────────────────────────────────
{
  const r = collectFromBases({ households: H([{ land: 10, adults: 2, harvest: 100 }]), ...OPTS, rate: 0.5 });
  check('the ground pays the land share of the rate', Math.abs(r.land - 0.5 * LAND_SHARE * 10 * 10) < 1e-12, `${r.land}`);
  check('the heads pay the head share', Math.abs(r.head - 0.5 * HEAD_SHARE * 2 * 1) < 1e-12, `${r.head}`);
  check('the harvest pays the store share', Math.abs(r.store - 0.5 * STORE_SHARE * 100) < 1e-12, `${r.store}`);
  check('the total is the sum of the three', Math.abs(r.total - (r.land + r.head + r.store)) < 1e-12);
}

// ── 2. A higher rate collects more, always ─────────────────────────────────────────────────────────────────
{
  const h = H([{ land: 5, adults: 3, harvest: 40, cash: 1000 }]);
  const a = collectFromBases({ households: h, ...OPTS, rate: 0.15 });
  const b = collectFromBases({ households: h, ...OPTS, rate: 0.45 });
  check('a punitive rate collects more than a light one', b.total > a.total * 2.9, `${a.total} then ${b.total}`);
  check('and three times the rate is three times the take', Math.abs(b.total - 3 * a.total) < 1e-9, `${b.total} against ${3 * a.total}`);
}

// ── 3. Nobody pays more than the coin in the purse, and the shortfall is reported ──────────────────────────
{
  const r = collectFromBases({ households: H([{ land: 100, adults: 4, harvest: 0, cash: 2 }]), ...OPTS, rate: 0.5 });
  check('a household with two coin pays two', Math.abs(r.paid[0] - 2) < 1e-12, `${r.paid[0]}`);
  check('the rest is reported unpaid, not netted against the land', r.unpaid > 0, `${r.unpaid}`);
  check('the take equals what was paid', Math.abs(r.total - 2) < 1e-12, `${r.total}`);
}

// ── 4. Empty households and empty bases ───────────────────────────────────────────────────────────────────
{
  const r = collectFromBases({ households: H([{ ae: 0, land: 50, adults: 0, harvest: 0 }]), ...OPTS, rate: 0.5 });
  check('a household with no adult-equivalent pays nothing', r.total === 0, `${r.total}`);
  const none = collectFromBases({ households: H([]), ...OPTS, rate: 0.5 });
  check('no households is no tax and no NaN', none.total === 0 && Number.isFinite(none.total));
  const zeroRate = collectFromBases({ households: H([{ land: 10 }]), ...OPTS, rate: 0 });
  check('a rate of zero collects nothing', zeroRate.total === 0);
  const noBases = collectFromBases({ households: H([{ land: 0, adults: 0, harvest: 0 }]), ...OPTS, rate: 0.45 });
  check('a household with nothing to tax pays nothing', noBases.total === 0);
}

// ── 5. The shares are the ones the module says they are ───────────────────────────────────────────────────
{
  check('the land share is the documented tenth', LAND_SHARE === 0.10);
  check('the head share is the documented twentieth', HEAD_SHARE === 0.05);
  check('the store share is the documented twentieth', STORE_SHARE === 0.05);
  const a = collectFromBases({ households: H([{ land: 10, adults: 0, harvest: 0, cash: 1e6 }]), ...OPTS, rate: 1 });
  check('the whole rate on the ground is a tenth of its value', Math.abs(a.land - 10) < 1e-9, `${a.land}`);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
