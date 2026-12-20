import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { deriveDailyBond } from '../src/game/dailyBond';
import { deriveSupplyOffers } from '../src/game/supplyContracts';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const BASE = 1767225600000;
let s = createFreshGameState(BASE, 11, createSeededRng(11));
const fresh = deriveDailyBond(s);
check('fresh relations unpublished not invented', fresh.relationsAr.join(' ').includes('غير منشور'));
check('fresh return no absence punishment', fresh.returnSummaryAr.join(' ').includes('بلا عقوبة غياب'));
check('no fake reward language anywhere',
  JSON.stringify(fresh).match(/جائزة|نقاط|سلسلة حضور/) === null);

// Real owner/shop/hunger -> stewardship + emergent + relation.
const owner = s.citizens[0]; const worker = s.citizens[1];
owner.wealth = 500;
s.citizenWealth = s.citizens.reduce((a, c) => a + Math.floor(c.wealth), 0);
const cube = s.cubes.find((c) => c.owner === 'player' && !c.themeId)!;
cube.themeId = 'shop'; cube.privateOwnerId = owner.id;
const emptyStore = Object.fromEntries(
  ['seeds','wheat','flour','bread','cotton','flax','cloth','clothes','hide','leather','shoes','tools','meal','drink','fish','crops','fruit','lamb','beef']
    .map((k) => [k, 0]));
s.chains.stores[`${cube.id}:0`] = { ...emptyStore, bread: 30 } as never;
s.warehouse.bread = 0; s.hungerFlag = true; s.lastMonthStats.unmetFood = 12;
s.privateAds = [{ id: 'ad-test', ownerId: owner.id, cubeId: cube.id, themeId: 'shop', wage: 12, filledBy: worker.id }];
const offer = deriveSupplyOffers(s).find((o) => o.kind === 'rescue')!;
s = gameReducer(s, { type: 'ACCEPT_SUPPLY_OFFER', offerId: offer.id });
s = gameReducer(s, { type: 'DELIVER_SUPPLY_CONTRACT', contractId: offer.id });
s = gameReducer(s, { type: 'SETTLE_SUPPLY_CONTRACT', contractId: offer.id });
const bond = deriveDailyBond(s);
check('relation ledger names owner settled', bond.relationsAr.join(' ').includes(owner.name)
  && bond.relationsAr.join(' ').includes('مسوّاة 1'));
check('stewardship names facility stock seats', bond.stewardshipAr.join(' ').includes('رعاية محل تجاري')
  && bond.stewardshipAr.join(' ').includes('مقاعد 1 مقعدًا من 1 مقعدًا'));
check('emergent event from real hunger', bond.emergentAr.join(' ').includes('غذاء غير ملبّى 12'));
check('shared project honest when none', bond.sharedProjectAr.join(' ').includes('غير منشور')
  || bond.sharedProjectAr.join(' ').includes('مشروع مشترك'));

// Absence shield -> return summary + decision that matters now.
s.absenceShieldUntilDay = s.day + 3; s.absenceShieldFloor = 40;
const returned = deriveDailyBond(s);
check('return summary shield + decision', returned.returnSummaryAr.join(' ').includes('درع انشقاق الغياب')
  && returned.returnSummaryAr.join(' ').includes('قرار يهم الآن'));

console.log(`v3100-daily-bond: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
