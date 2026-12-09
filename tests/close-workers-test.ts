// No-repeat gate — Gemini ideas audit (2026-12-09): workers/queues +
// clear separation, advisor sync + alerts, market pricing, shared
// memory state. Only the proven gaps are pinned here; systems that
// already hold (labor/housing queues, vision separation, stale-advisor
// filter, silver market) are not rebuilt.
import { createFreshGameState } from '../src/game/gameState';
import {
  distributePayrollToCitizens,
  getCrownCrewAssignments,
} from '../src/game/laborOffice';
import { buildActionNotifications } from '../src/game/actionNotifications';
import {
  derivedClothingPrice,
  derivedRepairFee,
  derivedShoesPrice,
  wholesalePrice,
} from '../src/game/pricing';
import { BASE_BUY_PRICES, THEMES, WAGE_BY_THEME } from '../src/game/constants';
import type { Citizen, Cube, OfficeFax, PriceMap } from '../src/game/types';
import type { EmbassyAgreement } from '../src/net/worldTypes';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  if (ok) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
};

// 1. Workers: a slot's crew is capped at crewSize, theme-matched and
//    duplicate-free in BOTH crew extraction and payroll distribution,
//    even if synced/corrupt state seats extra claimants on one slot.
{
  const s = createFreshGameState(1000);
  const cubes: Cube[] = s.cubes.map((c) => ({ ...c }));
  const farm = cubes.find(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  )!;
  farm.themeId = 'farm';
  farm.builtAt = 1;
  const crewSize = THEMES.farm.workers;
  const base = s.citizens[0];
  const mk = (id: number, theme: Citizen['jobThemeId']): Citizen => ({
    ...base, id, wealth: 0, birthMonth: -360,
    jobCubeId: farm.id, jobSlot: 0, jobThemeId: theme,
    employerId: null, cvFiled: true, cvFiledMonth: 0,
  });
  // crewSize+2 valid claimants (ids shuffled), one theme mismatch with
  // the lowest id, and a duplicate record of id 11.
  const pool: Citizen[] = [
    mk(13, 'farm'), mk(10, 'farm'), mk(12, 'farm'), mk(11, 'farm'),
    mk(9, 'sea'), mk(11, 'farm'),
  ];
  const { crew } = getCrownCrewAssignments(pool, cubes, 20);
  const farmCrew = crew.filter((m) => m.themeId === 'farm');
  check('crew extraction caps at crewSize', farmCrew.length === crewSize,
    `got ${farmCrew.length} ids=${farmCrew.map((m) => m.citizen.id)}`);
  check('crew extraction is theme-matched, deduped, id-ordered',
    farmCrew.map((m) => m.citizen.id).join(',') ===
      Array.from({ length: crewSize }, (_, i) => 10 + i).join(','),
    farmCrew.map((m) => m.citizen.id).join(','));
  const wage = WAGE_BY_THEME.farm ?? 0;
  const dist = distributePayrollToCitizens(pool, cubes, 20, wage * crewSize);
  const paidFarm = dist.citizens.filter((c) => c.wealth > 0);
  check('payroll pays only the capped crew, nobody extra',
    paidFarm.length === crewSize &&
      paidFarm.every((c) => c.wealth === wage) &&
      dist.distributed === wage * crewSize,
    `paid=${paidFarm.map((c) => `${c.id}:${c.wealth}`)} distributed=${dist.distributed}`);
}

// 2. Advisor alerts sync: duplicated synced records (same fax / same
//    embassy proposal) raise ONE notification each, badge included.
{
  const fax = (id: string): OfficeFax =>
    ({ id, month: 3, office: 'labor', textAr: 'برقية', status: 'unread' });
  const agreement = (id: string): EmbassyAgreement => ({
    id, hostUid: 'me', guestUid: 'other', status: 'pending',
    priceAgreed: 500, feeArrearsMonths: 0, createdMonth: 2,
    updatedAt: 1000, guestNameAr: 'جار', hostNameAr: 'أنا',
  });
  const items = buildActionNotifications({
    faxes: [fax('f1'), fax('f1'), fax('f2')],
    embassyAgreements: [agreement('a1'), agreement('a1')],
    pendingMarketClaimSilver: 0,
    pendingEmbassyPaymentGold: 0,
    myUid: 'me',
  });
  check('duplicated synced alerts dedupe by stable id',
    items.length === 3 &&
      new Set(items.map((i) => i.id)).size === 3,
    items.map((i) => i.id).join(','));
}

// 3. Market pricing: a corrupt/non-finite/non-positive shared price
//    falls back to the anchor, never to a floor price (module law:
//    "missing or forged prices fall back to the anchors").
{
  const corrupt = {
    ...BASE_BUY_PRICES,
    clothes: Number.NaN,
    shoes: -5,
    wheat: Number.POSITIVE_INFINITY,
    tools: 0,
  } as PriceMap;
  check('clothing price: corrupt live -> anchor',
    derivedClothingPrice(corrupt) === BASE_BUY_PRICES.clothes,
    `got ${derivedClothingPrice(corrupt)}`);
  check('shoes price: corrupt live -> anchor',
    derivedShoesPrice(corrupt) === BASE_BUY_PRICES.shoes,
    `got ${derivedShoesPrice(corrupt)}`);
  check('wholesale price: corrupt live -> anchor x band floor',
    wholesalePrice('wheat', corrupt) ===
      wholesalePrice('wheat', BASE_BUY_PRICES),
    `got ${wholesalePrice('wheat', corrupt)}`);
  check('repair fee: corrupt live -> anchor-based fee',
    derivedRepairFee(corrupt, 1, 1) ===
      derivedRepairFee(BASE_BUY_PRICES, 1, 1),
    `got ${derivedRepairFee(corrupt, 1, 1)}`);
  check('honest live prices still move the price',
    derivedClothingPrice({ ...BASE_BUY_PRICES, clothes: 30 }) === 30 &&
      wholesalePrice('wheat', { ...BASE_BUY_PRICES, wheat: 20 }) === 16);
}

console.log(`close-workers: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
