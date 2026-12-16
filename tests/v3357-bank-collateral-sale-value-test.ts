// V3.358 — bank collateral valuation at default: the default sale
// and the buyback ask price the SAME land+building value the loan
// was granted against. Before: a mosque pledged at 295 secured a
// 295 qard hasan, sold at bare-land 45 on the third miss, left a
// 250 shortfall on the palace, and could be bought back for 54 —
// building and all. No loan/term/trust numbers changed.
import { readFileSync } from 'node:fs';
import {
  executeBuybackCube,
  executeTakeLoan,
  getBankCubeAskPrice,
  getCollateralCubeValue,
  isEligibleCollateralCube,
  processBankMonth,
} from '../src/game/bank';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { findPalaceCube, getCubePurchasePrice } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.358 (${GAME_VERSION})`);

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const palace = findPalaceCube(fresh.cubes);
const eligible = fresh.cubes.filter((c) =>
  isEligibleCollateralCube(fresh.cubes, c, palace?.id ?? null, fresh.camp?.cubeId ?? null)
);
// The built plot with the widest land+building vs bare-land gap —
// the exact shape that produced the 295/45/250 defect.
const built = [...eligible].sort(
  (a, b) =>
    getCollateralCubeValue(fresh.cubes, b, fresh.prices) -
      getCubePurchasePrice(fresh.cubes, b) -
    (getCollateralCubeValue(fresh.cubes, a, fresh.prices) -
      getCubePurchasePrice(fresh.cubes, a))
)[0];
const value = getCollateralCubeValue(fresh.cubes, built, fresh.prices);
const bare = getCubePurchasePrice(fresh.cubes, built);
ok(value > bare + 100, 'built plot carries building value above bare land', { value, bare, theme: built.themeId });

function missMonths(state: GameState, months: number, bankGold?: number) {
  let cur = state;
  let last: ReturnType<typeof processBankMonth> | null = null;
  for (let m = 1; m <= months; m += 1) {
    last = processBankMonth({
      cubes: cur.cubes,
      gold: 0,
      treasurySilver: 0,
      palaceOfPeople: cur.palaceOfPeople,
      bankTrust: cur.bankTrust,
      bankLoans: cur.bankLoans,
      peoplesBank: bankGold == null ? cur.peoplesBank : { ...cur.peoplesBank, gold: bankGold },
      prices: cur.prices,
      dailyBought: {},
      dailySold: {},
      totalMonths: cur.totalMonths + m,
      day: cur.day,
      lastBankNetWorthWarnMonth: 0,
      isOffline: false,
    });
    cur = {
      ...cur,
      cubes: last.cubes,
      gold: last.gold,
      palaceOfPeople: last.palaceOfPeople,
      bankTrust: last.bankTrust,
      bankLoans: last.bankLoans,
      peoplesBank: last.peoplesBank,
    };
  }
  return { state: cur, last: last! };
}

// Full-value loan: granted against land+building, sold at the same.
const taken = executeTakeLoan(fresh, {
  principal: value,
  termMonths: 3,
  collateralCubeIds: [built.id],
});
ok(taken.success, 'loan granted at full land+building collateral value', taken.errorAr);
const palaceBefore = fresh.palaceOfPeople.gold;
const bankBefore = fresh.peoplesBank.gold;
const def = missMonths(taken.state, 3);
const defLoan = def.state.bankLoans.find((l) => l.principal === value);
ok(defLoan?.status === 'defaulted' && defLoan.paidSoFar === value,
  'third miss settles the whole debt from the sale, no shortfall', defLoan);
ok(def.state.palaceOfPeople.gold === palaceBefore,
  'palace made whole: no 250-style shortfall borne', def.state.palaceOfPeople.gold);
ok(def.state.peoplesBank.gold === bankBefore - value && def.state.gold === 0,
  'bank paid the full land+building price, surplus zero', {
    bank: def.state.peoplesBank.gold, gold: def.state.gold,
  });
ok(def.state.cubes[built.id].owner === 'bank' && def.state.bankTrust === 15,
  'plot sold to the bank, trust 70-15-40=15', def.state.bankTrust);
ok(def.last.officeFaxes.some((f) => f.textAr.includes('بقيمة الأرض والمبنى')),
  'sale fax names land+building value');

// Buyback ask is on the same value, not bare land under the building.
const ask = getBankCubeAskPrice(def.state.cubes, def.state.cubes[built.id], def.state.totalMonths + 3, def.state.prices);
ok(ask === Math.round(value * 1.2), 'buyback ask = 1.2x land+building value at seizure', { ask, value });
const richDef: GameState = { ...def.state, gold: 100000, totalMonths: def.state.totalMonths + 3 };
const bought = executeBuybackCube(richDef, built.id);
ok(bought.success && bought.state.cubes[built.id].owner === 'player' &&
  bought.state.peoplesBank.gold === def.state.peoplesBank.gold + ask,
  'buyback pays the full-value ask to the bank', bought.errorAr);

// Smaller debt: surplus of the full-value sale stays with the king.
const small = executeTakeLoan(fresh, {
  principal: 200,
  termMonths: 3,
  collateralCubeIds: [built.id],
});
ok(small.success, 'smaller loan on the same plot granted', small.errorAr);
const smallDef = missMonths(small.state, 3);
ok(smallDef.state.gold === value - 200 &&
  smallDef.state.palaceOfPeople.gold === palaceBefore &&
  smallDef.state.bankLoans[0].paidSoFar === 200,
  'surplus above the debt stays in the treasury', {
    gold: smallDef.state.gold, surplus: value - 200,
  });

// Honest shortfall: a synthetic debt above the plot value still
// leaves the excess on the palace — declared, never re-added.
const synth: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) => (c.id === built.id ? { ...c, collateralLoanId: 'synth' } : c)),
  bankLoans: [{
    id: 'synth', principal: 1000, repayable: 1000, termMonths: 6,
    startMonth: 0, monthsElapsed: 0, collateralCubeIds: [built.id],
    missedCount: 0, deferredDue: 0, paidSoFar: 0, status: 'active',
  }],
};
const synthDef = missMonths(synth, 3);
ok(synthDef.state.bankLoans[0].status === 'defaulted' &&
  synthDef.state.bankLoans[0].paidSoFar === value &&
  synthDef.state.palaceOfPeople.gold === palaceBefore + value,
  'debt above value: sale settles what the plot is worth, palace bears the rest',
  synthDef.state.bankLoans[0]);

// Bank gold short of the full value: no sale, no confiscation, the
// contract stays active and the default penalty lands once.
const poorBank = missMonths(taken.state, 4, value - 1);
ok(poorBank.state.bankLoans[0].status === 'active' &&
  poorBank.state.cubes[built.id].owner === 'player' &&
  poorBank.state.bankTrust === 70 - 20 - 40,
  'bank short of full value retries next month, penalty once', {
    trust: poorBank.state.bankTrust, loan: poorBank.state.bankLoans[0],
  });

// Display declares the unified valuation before signing.
const view = bankRequestSourceRepaymentView(fresh);
ok(view.linesAr.join(' ').includes('بنفس قيمة الأرض والمبنى اللي اتحسبت في الرهن') &&
  !view.linesAr.join(' ').includes('بسعر الأرض الفاضية بس'),
  'bank view declares same-value default sale');
const overlay = readFileSync(new URL('../src/components/BankOverlay.tsx', import.meta.url), 'utf8');
ok(overlay.includes('قيمة الرهن أرض ومبنى مع بعض') &&
  overlay.includes('البيع بنفس القيمة بسعر يوم البيع'),
  'picker declares land+building pledge and same-value sale before signing');

// One minute of real ticks: invariant holds.
let sim: GameState = fresh;
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
ok(sim.population === sim.citizens.length, '60 ticks keep population === citizens', {
  population: sim.population, citizens: sim.citizens.length,
});

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3357 bank collateral sale value: all ok');
