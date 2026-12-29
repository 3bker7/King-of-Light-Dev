// V3.899 — istisna pledge sale was attempted only on the
// active->frozen transition month and only if the People's Bank
// could afford the asset price that month; if it could not, the
// contract stayed frozen and the sale was never retried even after
// bank liquidity recovered. Frozen months must retry the sale.
import { createFreshGameState } from '../src/game/gameState';
import {
  createConstructionIstisna,
  processIstisnaMonth,
} from '../src/game/construction';
import { ISTISNA_COLLATERAL_ID, THEMES } from '../src/game/constants';
import { getCubePurchasePrice } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const host = createFreshGameState(42);
const palaceId = host.cubes.find((c) => c.themeId === 'palace')?.id;
const pledge = host.cubes.find(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId && c.id !== palaceId
)!;
const cubes = host.cubes.map((c) =>
  c.id === pledge.id
    ? { ...c, themeId: 'grand_market' as const, builtAt: 1, collateralLoanId: ISTISNA_COLLATERAL_ID }
    : c
);
const price = getCubePurchasePrice(cubes, cubes[pledge.id]) + THEMES.grand_market.cost;
const contract = {
  ...createConstructionIstisna(),
  status: 'active' as const,
  principal: 600, margin: 24, repayable: 624,
  missedCount: 1, pledgedCubeId: pledge.id,
};

// Freeze month: bank cannot afford the asset -> no sale, stays frozen.
const freeze = processIstisnaMonth({
  constructionIstisna: contract,
  peoplesBank: { ...host.peoplesBank, gold: 0 },
  gold: 0, bankTrust: host.bankTrust, totalMonths: 7, day: 210,
  cubes, inflationIndex: 100,
});
check('freeze month: contract frozen', freeze.constructionIstisna.status === 'frozen');
check('freeze month: no sale without bank liquidity',
  freeze.stats.collateralSold === 0 &&
  freeze.constructionIstisna.pledgedCubeId === pledge.id &&
  freeze.cubes[pledge.id].owner === 'player');

// Next month: bank liquidity recovered, still cannot pay -> sale retries.
const retry = processIstisnaMonth({
  constructionIstisna: freeze.constructionIstisna,
  peoplesBank: { ...host.peoplesBank, gold: price + 500 },
  gold: 0, bankTrust: freeze.bankTrust, totalMonths: 8, day: 240,
  cubes: freeze.cubes, inflationIndex: 100,
});
const bankShare = Math.min(price, 624);
check('retry month: pledge sold to bank',
  retry.cubes[pledge.id].owner === 'bank' &&
  retry.stats.collateralSold === price,
  `owner=${retry.cubes[pledge.id].owner} sold=${retry.stats.collateralSold} price=${price}`);
check('retry month: bank took only owed, surplus to treasury',
  retry.constructionIstisna.paidSoFar === bankShare &&
  retry.gold === price - bankShare,
  `paid=${retry.constructionIstisna.paidSoFar} gold=${retry.gold}`);
check('retry month: pledge consumed',
  retry.constructionIstisna.pledgedCubeId === null);
check('retry month: gold conserved',
  retry.gold + retry.peoplesBank.gold === price + 500);

// Control: first miss (not frozen yet) never sells.
const firstMiss = processIstisnaMonth({
  constructionIstisna: { ...contract, missedCount: 0 },
  peoplesBank: { ...host.peoplesBank, gold: price + 500 },
  gold: 0, bankTrust: host.bankTrust, totalMonths: 7, day: 210,
  cubes, inflationIndex: 100,
});
check('control first miss: no sale, still active',
  firstMiss.stats.collateralSold === 0 &&
  firstMiss.constructionIstisna.status === 'active');
check('version bumped', Number(GAME_VERSION.replace('V3.', '')) >= 899, GAME_VERSION);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3899 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
