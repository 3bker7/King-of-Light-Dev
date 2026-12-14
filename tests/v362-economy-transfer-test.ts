// V3.62 — economy transfer (measured sandbox pack 2026-12-10/11):
// matched world trade is price-neutral, retail scarcity counts only
// money-backed unmet need against empty shelves+warehouse, wholesale
// gold to treasury is metered, and investor (rank 4) enter band sits
// ABOVE rich (rank 3) so a modest owner is not top stratum.
// Run: bun tests/v362-economy-transfer-test.ts
import { readFileSync } from 'node:fs';
import { CLASS_BANDS, deriveClassFromInputs } from '../src/game/classes';
import { createEmptyChainTotals } from '../src/game/chains';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// Investor band ordering (rich-calibration, failing-first 2026-12-11)
check('investor enter > rich enter', CLASS_BANDS.investor.enter > CLASS_BANDS.rich.enter, JSON.stringify(CLASS_BANDS));
check('investor exit >= rich enter (hysteresis, no overlap trap)', CLASS_BANDS.investor.exit >= CLASS_BANDS.rich.enter, JSON.stringify(CLASS_BANDS.investor));
const modest = deriveClassFromInputs({ wealth: 124, monthlyIncome: 12, employed: true, ownedBusinesses: 1, outfitBand: null, score: 220 } as any, null);
const elite = deriveClassFromInputs({ wealth: 424, monthlyIncome: 12, employed: true, ownedBusinesses: 1, outfitBand: null, score: 520 } as any, null);
const richNonOwner = deriveClassFromInputs({ wealth: 420, monthlyIncome: 0, employed: true, ownedBusinesses: 0, outfitBand: null, score: 420 } as any, null);
check('modest owner score220 = rich (V3.204 wage-scale bands)', modest === 'rich', String(modest));
check('elite owner score520 = investor', elite === 'investor', String(elite));
check('rich non-owner score420 = rich', richNonOwner === 'rich', String(richNonOwner));

// Wholesale meter exists and starts at zero (meter only)
const totals: any = createEmptyChainTotals();
check('wholesaleToTreasuryGold meter exists = 0', totals.wholesaleToTreasuryGold === 0, String(totals.wholesaleToTreasuryGold));

// Matched trade price-neutral: no injection of matched volumes into
// daily bought/sold pressure in monthlyProcessor.
const mp = read('src/game/monthlyProcessor.ts');
check('matched trade not injected as bought pressure', !/nextDailyBought\[good\][^\n]*tradeSoldVolumes/.test(mp) && !/for \(const \[good, units\] of Object\.entries\(tradeSoldVolumes\)\) \{\s*\n\s*nextDailyBought/.test(mp));
check('matched trade neutrality documented in code', mp.includes('price-NEUTRAL'));

// Retail scarcity: unmet need counts only when shelves AND warehouse
// are empty and money remains (affordability is not scarcity).
const sp = read('src/game/spending.ts');
check('retail scarcity gate checks warehouse food', sp.includes('warehouseFood'));
check('retail scarcity gate requires remaining money', /leftoverAfterBasket <= 0 && warehouseFood <= 0 && remainingMoney > 0/.test(sp));
check('matched import demand counts bought units only', sp.includes('demandVolumes.crops = (demandVolumes.crops ?? 0) + importedThisHousehold'));
check('wholesale meter fed in spending + chains', sp.includes('wholesaleToTreasuryGold') && read('src/game/chains.ts').includes('wholesaleToTreasuryGold'));

// Compatibility hardening: investor-band calibration must NOT inflate
// the investment reserve. Owner rule: extra reserve = half to one
// plot price beyond land+project (not classGap to elite band).
{
  const { createFreshGameState } = await import('../src/game/gameState');
  const { computeInvestmentPlan } = await import('../src/game/privateLand');
  const { getCubePurchasePrice } = await import('../src/game/production');
  const fresh: any = createFreshGameState(3);
  const cube = fresh.cubes.find((c: any) => c.owner === 'player' && !c.themeId) ?? fresh.cubes[0];
  const crownPlot = getCubePurchasePrice(fresh.cubes, cube);
  const cit = { ...fresh.citizens[0], wealth: 80, traits: { ...fresh.citizens[0].traits, ambition: 'driven' } };
  const plan: any = computeInvestmentPlan({ citizen: cit, landPrice: Math.ceil(0.25 * crownPlot), crownPlotPrice: crownPlot, themeId: 'shop' });
  check('investment reserve <= one plot price', plan.reserveGold <= crownPlot, `reserve=${plan.reserveGold} plot=${crownPlot}`);
  check('investment reserve >= half plot price', plan.reserveGold >= Math.ceil(crownPlot / 2), `reserve=${plan.reserveGold} plot=${crownPlot}`);
}

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
