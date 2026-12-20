// V3.986 — land-market + shipment-arrival claims verified by
// execution. Land price is an administrative distance formula
// (treasury/reputation/time do not move it), there is no
// sell-to-market/rent land action, and the land face declares
// no market and no rent. Goods in transit are not destination
// stock and arrival is not guaranteed by date, declared.
// Face defects: the advisor treasury-full line promised
// expansion is «أرخص الآن» although the land price never
// changes with time or treasury; the chain store lines showed
// inbound goods under the store lines with no declaration
// beside them that they are not stock here and arrival is not
// guaranteed by date. No economy change.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { getCubePurchasePrice, makeSlotKey } from '../src/game/production';
import { landOwnershipPricePurchaseView } from '../src/game/landView';
import { warehouseShopShipmentCapacityTransportView } from '../src/game/warehouseShopView';
import { chainStoreLinesAr } from '../src/game/chains';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (lines: string[]) =>
  lines.every((l) => l.split('\n').every((seg) => words(seg) < 12));
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Land: price is distance only by execution — a full treasury
// and high reputation do not make the same land cheaper.
const neutral = fresh.cubes.filter(
  (c: any) => c.owner === 'neutral' && !c.naturalFeature);
const near = neutral[0];
const priceA = getCubePurchasePrice(fresh.cubes, near);
const rich: any = { ...fresh, gold: 99999, reputation: 100 };
check('land price ignores treasury/reputation',
  getCubePurchasePrice(rich.cubes, near) === priceA, String(priceA));
const nearView = landOwnershipPricePurchaseView(fresh, near.id);
const landText = nearView.linesAr.join('\n');
check('land declares administrative price, no market/rent',
  landText.includes('حساب مسافة إداري، مش عرض وطلب') &&
  landText.includes('ومفيش بيع أرضك لسوق') &&
  landText.includes('ولا تأجير أرض لحد'), landText);
check('land segments under 12 words', segmentsUnder12(nearView.linesAr));
const gameStateSrc = readFileSync('src/game/gameState.ts', 'utf8');
check('no sell/rent land action exists',
  !/SELL_CUBE|RENT_CUBE|SELL_LAND|RENT_LAND/.test(gameStateSrc));

// Face defect 1: advisor must not promise expansion is
// cheaper now; the price is by distance and does not rise
// with time.
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
check('advisor does not promise cheaper expansion now',
  !advisor.includes('أرخص الآن'));
check('advisor declares land price by distance, not time',
  advisor.includes('سعر الأرض بالمسافة، مش بالوقت'));

// Shipment: in-transit goods are not destination stock.
const whCube = fresh.cubes[0];
const key = makeSlotKey(whCube.id, 0);
const whState: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any, i: number) =>
    i === 0 ? { ...c, themeId: 'warehouse_bldg', owner: 'player' } : c),
  chains: {
    ...fresh.chains,
    stores: { ...fresh.chains.stores, [key]: { wheat: 2 } },
    jobs: [{
      id: 9994, resource: 'wheat', amount: 5,
      fromKey: 'elsewhere', toKey: key, phase: 'to_dest',
    }],
  },
};
const wh = warehouseShopShipmentCapacityTransportView(whState, whCube.id, 0);
check('in-transit excluded from destination stock',
  (wh as any).stockUnits === 2, String((wh as any).stockUnits));
check('warehouse declares in-transit not on shelf, no date',
  wh.linesAr.join('\n').includes('اللي بالطريق مش على الرف') &&
  wh.linesAr.join('\n').includes('ومش وصول مضمون بتاريخ'),
  wh.linesAr.join(' | '));
check('warehouse segments under 12 words', segmentsUnder12(wh.linesAr));

// Face defect 2: chain store lines show inbound under the
// store lines; they must declare beside it that inbound is
// not stock here and arrival is not guaranteed by date, and
// the store count itself must not absorb the inbound amount.
const chainLines = chainStoreLinesAr(
  [{ key: 'wheat' as any, label: 'قمح' }],
  { wheat: 2 } as any,
  { wheat: 5 } as any,
);
check('chain store count excludes inbound',
  chainLines.includes('قمح: 2 وحدتان') && !chainLines.includes('قمح: 7 وحدات'),
  chainLines.join(' | '));
check('chain inbound shown as its own line',
  chainLines.includes('قمح في الطريق: 5 وحدات'), chainLines.join(' | '));
check('chain declares inbound not stock here, no date',
  chainLines.includes('اللي في الطريق مش مخزون هنا') &&
  chainLines.includes('ومش وصول مضمون بتاريخ'),
  chainLines.join(' | '));
check('chain segments under 12 words', segmentsUnder12(chainLines));
const noInbound = chainStoreLinesAr(
  [{ key: 'wheat' as any, label: 'قمح' }],
  { wheat: 2 } as any,
  {} as any,
);
check('no inbound declaration when nothing inbound',
  !noInbound.some((l) => l.includes('في الطريق')),
  noInbound.join(' | '));

const [vmaj, vmin] = GAME_VERSION.replace('V', '').split('.').map(Number);
check('version at least V3.986',
  vmaj > 3 || (vmaj === 3 && vmin >= 986), GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
