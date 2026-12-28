/**
 * Houses unification — smallest independent Arabic UI slice per house.
 * Every number reads the houses.ts view-models (engine truth), never
 * a hand-typed claim: بيت المحل 20كجم/40لتر + دفتر صفقات حقيقية،
 * بيت المخزن 40كجم/80لتر مالك صريح + دفعات + فائض خروج فقط.
 * V3.337: both panels also read the one shipment/capacity/transport
 * view, remaining room counts inbound-reserved shelf space, and a
 * shop can cancel its inbound replenishment leg like a warehouse.
 */
import { incomingReservedFor } from '../game/capacityLedger';
import { shopHouseView, warehouseHouseView } from '../game/houses';
import { makeSlotKey } from '../game/production';
import {
  deriveStorageFacilities, type StockMap,
} from '../game/storageDistribution';
import type { Cube, GameState, SlotIndex } from '../game/types';
import { formatGoldAmountAr } from '../game/silver';
import {
  warehouseShopShipmentCapacityTransportView,
  type WarehouseShopShipmentCapacityTransportView,
} from '../game/warehouseShopView';

const box =
  'game-panel p-2.5 space-y-1.5 text-xs font-bold text-[#4F3F2B]';
const title = 'game-hero px-3 py-2 text-xs font-extrabold text-white';

// V3.799: capacity/used/reserved/remaining each stay under احمد's
// 12-word law — all real values kept, split across three visual lines.
function CapacityLines({ view }: {
  view: {
    capacityKg: number; capacityLitres: number;
    usedKg: number; usedLitres: number;
    reservedKg: number; reservedLitres: number;
    remainingAr: string;
  };
}) {
  return (
    <div className="tabular-nums-latin">
      <div>
        السعة {view.capacityKg} كيلو/{view.capacityLitres} لتر، المستخدم{' '}
        {view.usedKg} كيلو/{view.usedLitres} لتر
      </div>
      <div>
        والجاي في الطريق حاجز {view.reservedKg} كيلو/{view.reservedLitres} لتر
      </div>
      {/* V3.1036: reserved in-transit capacity declares beside
          it that it is not stock here, arrival has no date. */}
      {(view.reservedKg > 0 || view.reservedLitres > 0) && (
        <>
          <div>اللي في الطريق مش مخزون هنا</div>
          <div>ومش وصول مضمون بتاريخ</div>
        </>
      )}
      <div>ما بيرفعش سعة المركزي 3000 وحدة لكل خامة</div>
      <div>{view.remainingAr}</div>
    </div>
  );
}

function WarehouseShopCard({
  view,
}: { view: WarehouseShopShipmentCapacityTransportView }) {
  return (
    <div className="p-2 rounded-lg bg-white/70 border border-[#D8C9A3] space-y-1">
      <div className="font-extrabold">{view.titleAr}</div>
      {view.linesAr.map((line) => (
        <div key={line} className="whitespace-pre-line">{line}</div>
      ))}
    </div>
  );
}

function ShipmentList({
  view, onCancelShipment,
}: {
  view: WarehouseShopShipmentCapacityTransportView;
  onCancelShipment?: (jobId: number) => void;
}) {
  if (view.shipments.length === 0) return null;
  return (
    <div className="space-y-1">
      <div className="text-[#14524A] font-extrabold">الشحنات</div>
      {view.shipments.map((s) => (
        <div key={s.jobId} className="rounded-lg bg-white/60 border border-[#E3D3AC] p-1.5 space-y-0.5">
          <div className="tabular-nums-latin whitespace-pre-line">{s.labelAr}</div>
          <div className="text-xs text-[#6F5C43] whitespace-pre-line">{s.cancelAr}</div>
          {s.cancellable && onCancelShipment && (
            <button
              type="button"
              onClick={() => onCancelShipment(s.jobId)}
              className="min-h-11 py-1 px-3 rounded-lg bg-[#A83629] hover:bg-[#8E2A1F] text-white text-xs font-extrabold transition-colors"
            >
              إلغاء الشحنة
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export function ShopHousePanel({
  state, cube, slot, onCancelShipment,
}: {
  state: GameState; cube: Cube; slot: SlotIndex;
  onCancelShipment?: (jobId: number) => void;
}) {
  const key = makeSlotKey(cube.id, slot);
  const stock = (state.chains.stores[key] ?? {}) as StockMap;
  const ownerName =
    typeof cube.privateOwnerId === 'number'
      ? state.citizens.find((c) => c.id === cube.privateOwnerId)?.name ?? null
      : null;
  const view = shopHouseView({
    cube,
    stock,
    ownerNameAr: ownerName,
    reserved: incomingReservedFor(state.chains.jobs, key).incomingReserved,
  });
  const warehouseShopView = warehouseShopShipmentCapacityTransportView(
    state, cube.id, slot
  );
  const line = (label: string, l: typeof view.ledger.running) => (
    <div className="tabular-nums-latin">
      {/* V3.798: each ledger line stays under احمد's 12-word law —
          all six real values kept, split across two visual lines. */}
      <div>
        {label}: مبيعات {formatGoldAmountAr(l.sales)} · مشتريات {formatGoldAmountAr(l.purchases)}
      </div>
      <div>
        أجور {formatGoldAmountAr(l.wages)} · صيانة {formatGoldAmountAr(l.upkeep)} · ضريبة مشروع محصّلة {formatGoldAmountAr(l.tax)} ·{' '}
        <span className={l.net >= 0 ? 'text-[#2E7D43] font-extrabold' : 'text-[#A83629] font-extrabold'}>
          صافي الربح {formatGoldAmountAr(l.net)}
        </span>
      </div>
    </div>
  );
  return (
    <div data-ui="houses-panel" className={box} dir="rtl">
      <div data-ui="houses-hero" className={title}>المحل — المبيعات والربح</div>
      <WarehouseShopCard view={warehouseShopView} />
      <div>{view.ownerAr}</div>
      <CapacityLines view={view} />
      <div className={view.surplusExitOnly ? 'text-[#A83629] font-extrabold' : ''}>
        {view.surplusAr}
      </div>
      {/* V3.800: each stocked good on its own visual line, like the
          warehouse batches — joining them broke احمد's 12-word law
          once six goods were stocked. */}
      {view.stockLinesAr.length > 0 && (
        <>
          <div>الموجود:</div>
          {view.stockLinesAr.map((stockLine) => (
            <div key={stockLine}>{stockLine}</div>
          ))}
        </>
      )}
      <ShipmentList view={warehouseShopView} onCancelShipment={onCancelShipment} />
      {view.isPrivate ? (
        <>
          {line('الشهر الجاري', view.ledger.running)}
          {view.ledger.lastMonth && line('الشهر الماضي', view.ledger.lastMonth)}
        </>
      ) : null}
      <div className="text-xs text-[#6F5C43] whitespace-pre-line">{view.ledger.sourceAr}</div>
    </div>
  );
}

export function WarehouseHousePanel({
  state, cube, slot, onCancelShipment,
}: {
  state: GameState; cube: Cube; slot: SlotIndex;
  onCancelShipment?: (jobId: number) => void;
}) {
  const key = makeSlotKey(cube.id, slot);
  const facilities = deriveStorageFacilities(state.cubes, state.chains.stores, makeSlotKey);
  const warehouse = facilities.find((f) => f.key === key);
  if (!warehouse) return null;
  const ownerName =
    warehouse.owner !== 'treasury'
      ? state.citizens.find((c) => c.id === warehouse.owner)?.name ?? null
      : null;
  const view = warehouseHouseView({
    warehouse,
    facilities,
    inbound: state.chains.jobs
      .filter((j) => j.toKey === key)
      .map((j) => ({ resource: j.resource, amount: j.amount, fromKey: j.fromKey, phase: j.phase })),
    shipments: state.chains.jobs
      .filter((j) => j.fromKey === key || j.toKey === key)
      .map((j) => ({
        id: j.id,
        resource: j.resource,
        amount: j.amount,
        direction: j.toKey === key ? 'in' as const : 'out' as const,
        phase: j.phase,
        carrierWaitReasonAr: j.carrierWaitReasonAr,
        routeWaitReasonAr: j.routeWaitReasonAr,
        transportCostSilver: j.transportCostSilver,
        orderPriceSilver: j.order?.priceSilver,
      })),
    ownerNameAr: ownerName,
  });
  const warehouseShopView = warehouseShopShipmentCapacityTransportView(
    state, cube.id, slot
  );
  return (
    <div data-ui="houses-panel" className={box} dir="rtl">
      <div data-ui="houses-hero" className={title}>المخزن</div>
      <WarehouseShopCard view={warehouseShopView} />
      <div>{view.ownerAr}</div>
      <CapacityLines view={view} />
      <div className={view.surplusExitOnly ? 'text-[#A83629] font-extrabold' : ''}>
        {view.surplusAr}
      </div>
      {view.batches.length === 0 ? (
        <div>المخزن فاضي</div>
      ) : (
        view.batches.map((b, i) => <div key={`${b.good}-${i}`}>{b.labelAr}</div>)
      )}
      <div>{view.ownerShopsAr}</div>
      <ShipmentList view={warehouseShopView} onCancelShipment={onCancelShipment} />
      <div className="text-xs text-[#6F5C43]">{view.transportCostAr}</div>
      <div className="text-xs text-[#6F5C43] whitespace-pre-line">{view.kingWithdrawAr}</div>
    </div>
  );
}
