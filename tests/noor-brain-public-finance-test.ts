// The crown's revenue, instrument by instrument: each on its own base, and what a shock does to each.
//
// Run: npx tsx tests/noor-brain-public-finance-test.ts
import { financeYear, calibrate, shocked, stressStructure, instrumentBase, instrumentRevenue, describeFinance, FinanceBases, FinanceStructure, Shock } from '../src/ai/noor-brain/economy/EconomyPublicFinance';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' [' + detail + ']' : ''}`);
};

const BASES: FinanceBases = {
  trade: 1000, landValue: 500, adults: 100, households: 40, urbanHouseholds: 10, harvestValue: 800, taxableIncome: 300,
};
const outlays = { wages: 0, relief: 0, debtService: 0, administration: 0 };
const S = (name: string, instruments: { kind: any; rate: number }[], o = outlays): FinanceStructure => ({ name, instruments, outlays: o });

// ── 1. Each instrument falls on its own base and on nothing else ───────────────────────────────────────────
{
  const tradeOnly = financeYear(S('t', [{ kind: 'trade_duty', rate: 0.1 }]), BASES);
  check('a duty is a share of the market', tradeOnly.total === 100, `${tradeOnly.total}`);
  const landOnly = financeYear(S('l', [{ kind: 'land_tax', rate: 0.1 }]), BASES);
  check('a land tax is a share of the ground', landOnly.total === 50, `${landOnly.total}`);
  const headOnly = financeYear(S('h', [{ kind: 'household_tax', rate: 1 }]), BASES);
  check('a household tax is a sum per household', headOnly.total === 40, `${headOnly.total}`);
  const urbanOnly = financeYear(S('u', [{ kind: 'urban_levy', rate: 1 }]), BASES);
  check('an urban levy reaches only the town', urbanOnly.total === 10, `${urbanOnly.total}`);
  const kindOnly = financeYear(S('k', [{ kind: 'kind_obligation', rate: 0.25 }]), BASES);
  check('an obligation in grain is a share of the harvest', kindOnly.total === 200, `${kindOnly.total}`);
  const incomeOnly = financeYear(S('i', [{ kind: 'income_tax', rate: 0.2 }]), BASES);
  check('the existing tax is a share of income above the line', Math.abs(incomeOnly.total - 60) < 1e-12, `${incomeOnly.total}`);
  check('the bases are the bases the caller named', instrumentBase('trade_duty', BASES) === 1000 && instrumentBase('household_tax', BASES) === 40);
  check('a rate of one on a share instrument returns its whole base', instrumentRevenue('land_tax', 1, BASES) === 500);
}

// ── 2. A shock to one base leaves the others alone ─────────────────────────────────────────────────────────
{
  const after = shocked(BASES, { name: 'bad harvest', harvestValue: 0.7 });
  check('the harvest base falls by the shock', Math.abs(after.harvestValue - 560) < 1e-12, `${after.harvestValue}`);
  check('a base the shock does not name is untouched', after.trade === BASES.trade && after.landValue === BASES.landValue);
  const landStructure = financeYear(S('l', [{ kind: 'land_tax', rate: 0.1 }]), after);
  check('a land tax is unmoved by a bad harvest', landStructure.total === 50, `${landStructure.total}`);
  const kindStructure = financeYear(S('k', [{ kind: 'kind_obligation', rate: 0.25 }]), after);
  check('an obligation in grain falls with it', Math.abs(kindStructure.total - 140) < 1e-12, `${kindStructure.total}`);
}

// ── 3. Two structures at the same revenue are not the same structure ───────────────────────────────────────
{
  const TARGET = 60;
  const income = calibrate(S('income', [{ kind: 'income_tax', rate: 0.2 }]), BASES, TARGET);
  const land = calibrate(S('land', [{ kind: 'land_tax', rate: 0.12 }]), BASES, TARGET);
  const kind = calibrate(S('grain', [{ kind: 'kind_obligation', rate: 0.075 }]), BASES, TARGET);
  const a = financeYear(income, BASES), b = financeYear(land, BASES), c = financeYear(kind, BASES);
  check('every structure raises the target in the base year', Math.abs(a.total - TARGET) < 1e-9 && Math.abs(b.total - TARGET) < 1e-9 && Math.abs(c.total - TARGET) < 1e-9, `${a.total} ${b.total} ${c.total}`);
  const shock: Shock = { name: 'bad harvest', harvestValue: 0.6, trade: 0.8, taxableIncome: 0.75 };
  const sa = stressStructure(income, BASES, [shock]);
  const sb = stressStructure(land, BASES, [shock]);
  const sc = stressStructure(kind, BASES, [shock]);
  check('the income tax falls with the harvest because income does', sa.byShock[0].revenue < TARGET, `${sa.byShock[0].revenue.toFixed(2)}`);
  check('the land tax does not fall at all', Math.abs(sb.byShock[0].revenue - TARGET) < 1e-9, `${sb.byShock[0].revenue.toFixed(2)}`);
  check('the grain obligation falls hardest', sc.byShock[0].revenue < sa.byShock[0].revenue, `${sc.byShock[0].revenue.toFixed(2)} vs ${sa.byShock[0].revenue.toFixed(2)}`);
  check('the change is reported as a share of the base year', Math.abs(sb.byShock[0].changeShare) < 1e-12, `${sb.byShock[0].changeShare}`);
}

// ── 4. Bills do not fall when revenue does ─────────────────────────────────────────────────────────────────
{
  const s = S('mixed', [{ kind: 'trade_duty', rate: 0.1 }], { wages: 20, relief: 10, debtService: 5, administration: 5 });
  const good = financeYear(s, BASES);
  check('the outlays are summed', good.outlayTotal === 40, `${good.outlayTotal}`);
  check('a good year leaves a surplus', Math.abs(good.balance - 60) < 1e-12, `${good.balance}`);
  const bad = financeYear(s, shocked(BASES, { name: 'trade gone', trade: 0.5 }));
  check('a bad year leaves the bills where they were', bad.outlayTotal === 40, `${bad.outlayTotal}`);
  check('and the balance falls with the revenue', Math.abs(bad.balance - 10) < 1e-12, `${bad.balance}`);
  const st = stressStructure(s, BASES, [{ name: 'crisis', trade: 0.5, reliefExtra: 30 }]);
  check('relief the crisis forces is carried into the balance', Math.abs(st.byShock[0].balance - (50 - 40 - 30)) < 1e-9, `${st.byShock[0].balance}`);
}

// ── 5. Nothing invented where there is nothing ─────────────────────────────────────────────────────────────
{
  const empty: FinanceBases = { trade: 0, landValue: 0, adults: 0, households: 0, urbanHouseholds: 0, harvestValue: 0, taxableIncome: 0 };
  const f = financeYear(S('e', [{ kind: 'trade_duty', rate: 0.1 }]), empty);
  check('a kingdom with no base raises nothing', f.total === 0, `${f.total}`);
  check('and no share is invented', f.shares.trade_duty === 0, `${f.shares.trade_duty}`);
  const c = calibrate(S('e', [{ kind: 'trade_duty', rate: 0.1 }]), empty, 100);
  check('calibrating against an empty base changes no rate', c.instruments[0].rate === 0.1, `${c.instruments[0].rate}`);
  check('and produces no NaN', Number.isFinite(c.instruments[0].rate));
  const many = financeYear(S('m', [{ kind: 'trade_duty', rate: 0.5 }, { kind: 'land_tax', rate: 0.5 }]), BASES);
  check('shares sum to one when there is revenue', Math.abs(many.shares.trade_duty + many.shares.land_tax - 1) < 1e-12);
}

// ── 6. The plain reading ──────────────────────────────────────────────────────────────────────────────────
{
  const f = financeYear(S('kingdom', [{ kind: 'trade_duty', rate: 0.1 }, { kind: 'land_tax', rate: 0.1 }], { wages: 10, relief: 5, debtService: 0, administration: 5 }), BASES);
  const lines = describeFinance(f, 'year 40');
  check('the first line is the total, the spend and the balance', lines[0].startsWith('year 40: raised 150.00, spent 20.00, balance +130.00'), lines[0]);
  check('one line per instrument with its base', lines.some((l) => l.includes('trade_duty: rate 0.1000 on a base of 1000.00 raises 100.00')), JSON.stringify(lines));
  check('the share of revenue is given', lines[1].includes('66.7% of revenue'), lines[1]);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
