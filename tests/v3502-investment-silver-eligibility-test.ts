// V3.502 — investment silver eligibility = settlement purse.
// Wage silver is a 0-99 fraction; purseGold caps it and floors, so
// eligibility, plan self-contribution and settlement must all read
// that one definition. Uncapped wageSilver/100 in the founder plan
// let a forged 10,000 silver read as 100 gold of self-contribution
// that settlement/purseAdd could never spend.
import { computeInvestmentPlan } from '../src/game/privateLand';
import {
  createInvestmentContract,
  purseGold,
  settleInvestmentContractsMonth,
} from '../src/game/investmentFinance';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};

check('version stamped >=V3.502', Number(GAME_VERSION.replace('V3.', '')) >= 502, GAME_VERSION);

const planFor = (citizen: any) => computeInvestmentPlan({
  citizen, landPrice: 20, crownPlotPrice: 80, themeId: 'shop' as any,
});

// Forged silver fortune: no whole gold of self-contribution.
const forged: any = { id: 1, name: 'مزور', wealth: 0, wageSilver: 10000, traits: {} };
check('forged wageSilver does not inflate self-contribution',
  planFor(forged).selfContribution === 0,
  String(planFor(forged).selfContribution));
check('purseGold caps forged silver at the fraction',
  purseGold(forged) === 0, String(purseGold(forged)));

// Honest fraction: wealth 10 + 99 silver floors to 10 everywhere.
const honest: any = { id: 1, name: 'صادق', wealth: 10, wageSilver: 99, traits: {} };
check('honest silver fraction floors identically in plan',
  planFor(honest).selfContribution === 10,
  String(planFor(honest).selfContribution));

// Settlement reads the same purse: reserve 10, wealth 10, silver 99
// defers (no whole gold above reserve); wealth 11 pays 1.
const qard = createInvestmentContract({
  id: 'fin-v3502', kind: 'qard_hasan', founderId: 1, cubeId: 7,
  amountGold: 12, planTotal: 100, projectCost: 50, month: 0,
});
const settle = (citizen: any) => settleInvestmentContractsMonth({
  contracts: [qard], citizens: [citizen], cubes: [], gold: 100,
  totalMonths: 1, reserveByCitizen: new Map([[1, 10]]),
});
const deferred = settle(honest);
check('settlement defers on silver fraction alone',
  deferred.contracts[0].deferredMonths === 1 && deferred.gold === 100,
  JSON.stringify(deferred.contracts[0]));
const paid = settle({ ...honest, wealth: 11 });
check('settlement pays whole gold above reserve',
  paid.contracts[0].paidGold === 1 && paid.gold === 101,
  JSON.stringify(paid.contracts[0]));

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
