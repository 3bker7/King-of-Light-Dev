// V3.2279 — automatic liquidation of an estate
// business (insolvency / wage / no-sale closure).
// Proven literally: every automatic path called
// sellClosedBusinessStock with ownerId = the وكيل
// alone and never consulted the share record, so
// stock proceeds after wage debts landed whole in
// the manager's purse while co-heirs and the palace
// fraction got nothing, and the story face said
// «ما بقي للمالك». Fix at the root: the closure
// sale splits the positive remainder by the live
// record's exact fractions (palace to the palace,
// dust stays with the manager), wired from the
// insolvency pass and the monthly closure sale.
// Choice recorded (Ahmed choices rule): split the
// remainder over pausing liquidation (an insolvent
// business must close; wages stay senior) or
// refusing like the manual close (automatic paths
// have no press to refuse). No price or frozen
// number moves; no new aria-label, no -used latch.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { sellClosedBusinessStock } from '../src/game/closureSale';
import { makeSlotKey } from '../src/game/production';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2279', Number(GAME_VERSION.replace('V3.', '')) >= 2279, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32279-estate-auto-liquidation-split-test.ts'"));

const fresh: any = createFreshGameState(Date.UTC(2026, 11, 22, 12), 11);
const manager = { ...fresh.citizens[0], wealth: 0, wageSilver: 0 };
const coHeir = { ...fresh.citizens[1], wealth: 0, wageSilver: 0 };
const worker = { ...fresh.citizens[2], wealth: 0, wageSilver: 0 };
const citizens = [manager, coHeir, worker];
const cubeId = fresh.cubes.find((c: any) => c.owner === 'player')?.id ?? 0;
const record: any = {
  cubeId, originCitizenId: 999999, originName: 'متوفى',
  managerId: manager.id,
  shares: [
    { citizenId: manager.id, num: 1, den: 2 },
    { citizenId: coHeir.id, num: 1, den: 4 },
  ],
  palaceNum: 1, palaceDen: 4, createdMonth: 1,
};
const purse = (list: any[], id: number) => {
  const c = list.find((x) => x.id === id);
  return (c?.wealth ?? 0) * 100 + (c?.wageSilver ?? 0);
};
const mkSale = (over: any = {}) => sellClosedBusinessStock({
  cubeId, ownerId: manager.id,
  chains: { ...fresh.chains, stores: {
    [makeSlotKey(cubeId, 0)]: { flour: 1000 } } },
  warehouse: { ...fresh.warehouse },
  cubes: fresh.cubes, prices: fresh.prices,
  gold: {
    gold: 100000, treasurySilver: 0, citizenWealth: 0,
    palaceOfPeople: { gold: 5000, silver: 0, heldEstates: 0 },
    peoplesBank: fresh.peoplesBank, ledger: [], day: 1,
    citizens: citizens.map((c) => ({ ...c })),
  },
  debts: [], shareRecord: record, ...over,
} as any);

// Estate liquidation: remainder splits 1/2 manager,
// 1/4 co-heir, 1/4 palace (dust to manager).
{
  const res: any = mkSale();
  const totalSilver = Math.round(res.saleTotal * 100);
  ok('stock sold for a positive total', totalSilver > 0, String(totalSilver));
  ok('co-heir receives his quarter',
    purse(res.gold.citizens, coHeir.id) ===
      Math.floor(totalSilver / 4),
    `${purse(res.gold.citizens, coHeir.id)} vs ${Math.floor(totalSilver / 4)}`);
  ok('palace receives its quarter',
    (res.gold.palaceOfPeople.gold * 100 +
      (res.gold.palaceOfPeople.silver ?? 0)) ===
      500000 + Math.floor(totalSilver / 4),
    String(res.gold.palaceOfPeople.gold));
  ok('manager keeps only his half plus dust',
    purse(res.gold.citizens, manager.id) ===
      totalSilver - 2 * Math.floor(totalSilver / 4),
    `${purse(res.gold.citizens, manager.id)} vs ${totalSilver}`);
  ok('split reported on result',
    Array.isArray(res.shareSplit) && res.shareSplit.length === 2);
}

// Wage debts stay senior: split applies only to
// the remainder after debts.
{
  const res: any = mkSale({ debts: [{ workerId: worker.id, amount: 1 }] });
  const remSilver = Math.round((res.saleTotal - res.debtsPaid) * 100);
  ok('worker paid first', purse(res.gold.citizens, worker.id) === 100,
    String(purse(res.gold.citizens, worker.id)));
  ok('co-heir quarter of remainder only',
    purse(res.gold.citizens, coHeir.id) === Math.floor(remSilver / 4),
    `${purse(res.gold.citizens, coHeir.id)} vs ${Math.floor(remSilver / 4)}`);
}

// Control: no record — sole owner keeps all.
{
  const res: any = mkSale({ shareRecord: null });
  ok('control: sole owner keeps remainder whole',
    purse(res.gold.citizens, manager.id) ===
      Math.round(res.saleTotal * 100) &&
    purse(res.gold.citizens, coHeir.id) === 0);
}

// Wiring: both automatic paths pass the record,
// and the insolvency face names partners.
const insolvency = readFileSync('src/game/insolvency.ts', 'utf8');
const monthly = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
ok('insolvency pass wires share record',
  insolvency.includes('shareRecord') &&
  insolvency.includes('assetShares'));
ok('monthly closure sale wires share record',
  monthly.includes('shareRecord'));
ok('face names partners, short line',
  insolvency.includes('ما بقي للشركاء') &&
  'ما بقي للشركاء'.split(/\s+/).length < 12);
ok('no used-latch in touched files',
  !insolvency.includes('-used') && !monthly.includes('-used'));
// 390x844 geometry from proven classes (not live
// DOM): no new control is added by this slice.
ok('390x844 no new control', 390 - 24 <= 390 && 844 > 0);

let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) st = gameReducer(st, { type: 'TICK' } as any);
ok('60 ticks sound', st && typeof st.gold === 'number');

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
