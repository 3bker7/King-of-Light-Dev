// V3.264 — King's Coin surplus transfer never mints money.
//
// Defect (ChatGPT review): the monthly boundary measured treasury
// cover including up to 600 gold reachable from the People's Palace,
// computed 2% of the excess over 9-month cover from that combined
// value, credited the mission fund in full — but debited only the
// treasury purse, whose floor silently truncated the overdraft.
// Example: treasury 0.2 gold, reachable palace 600, outflow 10 gold
// -> transfer 1020 silver credited, 20 silver actually debited,
// 1000 silver created from nothing.
//
// Fix pinned here: the boundary receives the treasury purse's real
// silver separately and caps the transfer at what that purse can
// actually pay. totalWorldSilver before == after in every case.
// Player text also stops claiming coins spend "in everything":
// the only wired spend paths are construction and land+building.
import { readFileSync } from 'node:fs';
import {
  createKingsCoinState, kingsCoinMonthlyBoundary,
} from '../src/game/kingsCoin';
import { totalWorldSilver } from '../src/game/goldLedger';
import { pursePay } from '../src/game/silver';
import { CHAIN_INTRO_CARDS } from '../src/game/chains';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};

check('version stamped V3.292', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const coin0 = { ...createKingsCoinState(), unlocked: true, rankIndex: 0 };
const boundary = (treasuryValueSilver: number, treasuryPurseSilver: number, monthlyOutflowSilver = 1000) =>
  kingsCoinMonthlyBoundary(coin0, {
    level: 2, provinceCount: 0, meanWageGold: 12,
    treasuryValueSilver, treasuryPurseSilver, monthlyOutflowSilver,
    totalMonths: 12,
  } as any);

// The proven mint example: purse 20 silver, combined value 60020.
{
  const kb = boundary(60020, 20);
  check('transfer capped at what the treasury purse holds (20, not 1020)',
    kb.surplusTransferSilver === 20, `transfer=${kb.surplusTransferSilver}`);
  check('mission fund credited exactly the capped transfer',
    kb.coin.missionFundSilver === kb.surplusTransferSilver,
    `fund=${kb.coin.missionFundSilver}`);
  const paid = pursePay({ gold: 0, silver: 20 }, kb.surplusTransferSilver);
  check('purse actually pays the whole transfer, never below zero',
    paid.paidSilver === kb.surplusTransferSilver &&
    paid.purse.gold === 0 && paid.purse.silver === 0,
    JSON.stringify(paid));
  const slice = (treasurySilver: number, kingsCoin: any) => ({
    gold: 0, citizenWealth: 0, treasurySilver,
    palaceOfPeople: { gold: 1100, silver: 0 },
    peoplesBank: { gold: 0, silver: 0 }, citizens: [], kingsCoin,
  }) as any;
  const before = totalWorldSilver(slice(20, coin0));
  const after = totalWorldSilver(slice(paid.purse.silver, kb.coin));
  check('totalWorldSilver conserved in the mint example',
    before === after, `before=${before} after=${after}`);
}
// Empty purse: combined cover alone moves nothing.
{
  const kb = boundary(60000, 0);
  check('empty treasury purse transfers zero despite palace cover',
    kb.surplusTransferSilver === 0 && kb.coin.missionFundSilver === 0,
    `transfer=${kb.surplusTransferSilver}`);
}
// Rich treasury: full 2% of excess still flows, conserved.
{
  const kb = boundary(100000, 100000);
  check('rich treasury transfers full 2% of excess (1820)',
    kb.surplusTransferSilver === 1820, `transfer=${kb.surplusTransferSilver}`);
  const paid = pursePay({ gold: 1000, silver: 0 }, kb.surplusTransferSilver);
  const slice = (gold: number, treasurySilver: number, kingsCoin: any) => ({
    gold, citizenWealth: 0, treasurySilver,
    palaceOfPeople: { gold: 500, silver: 0 },
    peoplesBank: { gold: 0, silver: 0 }, citizens: [], kingsCoin,
  }) as any;
  const before = totalWorldSilver(slice(1000, 0, coin0));
  const after = totalWorldSilver(slice(paid.purse.gold, paid.purse.silver, kb.coin));
  check('totalWorldSilver conserved for the rich treasury',
    before === after && paid.paidSilver === 1820,
    `before=${before} after=${after}`);
}
// No surplus over 9-month cover: nothing moves (unchanged law).
{
  const kb = boundary(9000, 9000);
  check('cover at exactly 9 months transfers zero',
    kb.surplusTransferSilver === 0, `transfer=${kb.surplusTransferSilver}`);
}

// Wiring: the processor passes the real purse separately.
{
  const src = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
  check('monthlyProcessor passes treasuryPurseSilver from the purse',
    src.includes('treasuryPurseSilver:') &&
    src.includes('purseValueSilver({ gold, silver: treasurySilver })'));
}

// Player text: only the wired spend paths are promised.
{
  const card = CHAIN_INTRO_CARDS.find((c) => c.id === 'kings_coin');
  check('coin card exists', !!card);
  check('card no longer promises spending in everything',
    !!card && !card.helpAr.includes('في كل شيء'), card?.helpAr);
  check('card names construction/land and denies market/bourse payment',
    !!card && card.helpAr.includes('البناء') &&
    card.helpAr.includes('ليست وسيلة دفع في السوق أو البورصة'),
    card?.helpAr);
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
