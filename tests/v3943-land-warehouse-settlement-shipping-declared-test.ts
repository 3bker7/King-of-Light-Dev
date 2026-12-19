// V3.943 — land + warehouse/shop claims verified by execution:
// land purchase settles to People's Palace with no named seller and
// no land sale-to-market/rental, declared since V3.924; warehouse/
// shop transport is a reserved citizen carrier with no independent
// shipping company and no guaranteed arrival date, declared on the
// face. Face defect: ShipmentList rendered the shipment cancel line
// without whitespace-pre-line, swallowing its explicit break and
// assembling a 16-word segment past the under-12-words law.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { landOwnershipPricePurchaseView } from '../src/game/landView';
import { makeSlotKey } from '../src/game/production';
import { warehouseShopShipmentCapacityTransportView } from '../src/game/warehouseShopView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

const T0 = 1_700_000_000_000;
const fresh: any = createFreshGameState(T0, T0, undefined, true, undefined, true);

// Land: execution — purchase settles exact price to People's Palace.
const purch = fresh.cubes.find(
  (c: any) => landOwnershipPricePurchaseView(fresh, c.id).purchasable);
check('a purchasable neutral plot exists', !!purch);
const landView = landOwnershipPricePurchaseView(fresh, purch.id);
const price = landView.purchasePrice;
const after: any = gameReducer(fresh, { type: 'BUY_CUBE', cubeId: purch.id, now: T0 } as any);
check('bought plot becomes player-owned', after.cubes[purch.id].owner === 'player');
const treasurySilverDelta =
  (after.gold - fresh.gold) * 100 + (after.treasurySilver - fresh.treasurySilver);
check('treasury pays exact price', treasurySilverDelta === -Math.round(price * 100),
  `${treasurySilverDelta} vs ${-Math.round(price * 100)}`);
check('palace receives the settlement', after.palaceOfPeople.gold > fresh.palaceOfPeople.gold,
  `${fresh.palaceOfPeople.gold} -> ${after.palaceOfPeople.gold}`);
const landText = landView.linesAr.join('\n');
check('land face declares no named seller', landText.includes('مفيش بائع مسمى'));
check('land face declares money goes to palace', landText.includes('الفلوس بتروح لقصر الشعب'));
check('land face declares no sale to market', landText.includes('مفيش بيع أرضك لسوق'));
check('land face declares no land rental', landText.includes('ولا تأجير أرض لحد'));
check('land segments under 12 words',
  landView.linesAr.every((l) => l.split('\n').every((s) => words(s) < 12)));

// Warehouse/shop: face declares carrier-only transport limits.
const shop = fresh.cubes.find((c: any) => c.themeId === 'shop');
const key = makeSlotKey(shop.id, 0);
const job = { id: 999001, resource: 'wheat', amount: 2, fromKey: 'x', toKey: key, phase: 'to_source' };
const withJob = { ...fresh, chains: { ...fresh.chains, jobs: [...fresh.chains.jobs, job] } };
const whView: any = warehouseShopShipmentCapacityTransportView(withJob, shop.id, 0);
const whText = whView.linesAr.join('\n');
check('warehouse face declares no shipping company',
  whText.includes('مفيش شركة شحن مستقلة'));
check('warehouse face declares no guaranteed arrival date',
  whText.includes('مش وصول مضمون بتاريخ'));
check('warehouse segments under 12 words',
  whView.linesAr.every((l: string) => l.split('\n').every((s) => words(s) < 12)));

// Face defect: cancel line breaks must survive rendering.
const shipment = whView.shipments.find((s: any) => s.jobId === 999001);
check('cancellable shipment exists by execution', !!shipment?.cancellable);
check('cancel line carries explicit break', shipment.cancelAr.includes('\n'));
check('cancel segments under 12 words',
  shipment.cancelAr.split('\n').every((s: string) => words(s) < 12));
check('cancel assembled would break the law', words(shipment.cancelAr) >= 12,
  String(words(shipment.cancelAr)));
const housePanels = readFileSync('src/components/HousePanels.tsx', 'utf8');
check('shipment cancel line preserves breaks',
  /whitespace-pre-line[^>]*>\{s\.cancelAr\}/.test(housePanels));

check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 943, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3943 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
