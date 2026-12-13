// V3.191 owner liquidity accuracy (Instinct diagnosis, بيرو inspected):
// no separation between household purse and project capital — an
// owner could spend next month's wage bill on leisure/clothes, then
// wages went unpaid (seed42 months 10-12 debts 14-42 gold while
// owners held real gold). Discretionary gates now measure wealth
// ABOVE the wage reserve (filled seats' wages + recorded wage debt);
// food buying untouched. Measured 12mo seed11+42 no-tax/welfare:
// fingerprints/poverty held exactly (13.33/19.05, 27.27/45.83),
// decision-private similarity 9.09% held, silver conserved — the
// guard binds only when an owner would otherwise eat the reserve.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n); } };
const sp = readFileSync(new URL('../src/game/spending.ts', import.meta.url), 'utf8');
const mp = readFileSync(new URL('../src/game/monthlyProcessor.ts', import.meta.url), 'utf8');
check('reserve = filled wage + unpaid debt', sp.includes('ad.filledBy != null ? Math.max(0, ad.wage) : 0') && sp.includes('ad.unpaidWage ?? 0'));
check('leisure gates use discretionary wealth', (sp.match(/discretionaryWealth\(citizen\) >=/g) ?? []).length >= 9 && !sp.includes('citizen.wealth >= 30'));
check('clothes/shoes reserve includes wage reserve', (sp.match(/wageReserveByOwner\.get\(citizen\.id\)/g) ?? []).length >= 2);
check('monthly processor passes live ads', mp.includes('privateAds,\n  });'));
console.log(`v3191-wage-reserve: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
