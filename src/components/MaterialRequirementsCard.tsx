import { Coins, Hammer, Handshake, Megaphone, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { MATERIAL_PRODUCER_THEME, THEMES } from '../game/constants';
import { getEffectiveBuyPrice } from '../game/economy';
import { checkMaterialCosts } from '../game/production';
import { STRINGS } from '../game/strings';
import type {
  Cube,
  MaterialRequest,
  PriceMap,
  ThemeId,
  TradedResourceKey,
  Warehouse,
} from '../game/types';
import { ResourceIcon } from './ResourceIcon';

interface MaterialRequirementsCardProps {
  themeId: ThemeId;
  level: 1 | 2;
  warehouse: Warehouse;
  gold: number;
  prices: PriceMap;
  cubes: Cube[];
  showActions?: boolean;
  /** Developer mode active: the level-2 material gate reads open. */
  isDeveloper?: boolean;
  onBuyMaterials?: (items: Partial<Record<TradedResourceKey, number>>) => void;
  onBuildProducer?: (resource: TradedResourceKey) => void;
  /** V3.193 four routes per material chip (احمد). */
  materialRequests?: MaterialRequest[];
  alliedCount?: number;
  onPublishMaterialRequest?: (
    channel: 'market' | 'alliance',
    resource: TradedResourceKey,
    quantity: number
  ) => void;
  onCancelMaterialRequest?: (requestId: string) => void;
  onOpenAlliance?: () => void;
}

export function MaterialRequirementsCard({
  themeId,
  level,
  warehouse,
  gold,
  prices,
  cubes,
  showActions = false,
  isDeveloper = false,
  onBuyMaterials,
  onBuildProducer,
  materialRequests = [],
  alliedCount = 0,
  onPublishMaterialRequest,
  onCancelMaterialRequest,
  onOpenAlliance,
}: MaterialRequirementsCardProps) {
  const [picked, setPicked] = useState<TradedResourceKey | null>(null);

  const def = THEMES[themeId];
  const matEntries = def.materialCosts
    ? (
        Object.entries(def.materialCosts) as Array<[TradedResourceKey, number]>
      ).filter(([, amt]) => amt > 0)
    : [];

  if (matEntries.length === 0) return null;

  // V3.293: a level-1 player sees the card and learns the four
  // routes before they open — no silent absence. Materials are
  // not required (and nothing is buyable here) until level 2;
  // purchase logic and numbers are untouched.
  if (level < 2 && !isDeveloper) {
    return (
      <div className="space-y-1.5" role="group" aria-label="خامات البناء">
        <div className="flex items-center flex-wrap gap-1.5">
          {matEntries.map(([res, needed]) => (
            <span
              key={res}
              className="inline-flex items-center gap-1 px-2 py-1.5 min-h-[32px] rounded-md border border-[#E3D3AC] bg-[#FDF8EC] text-[11px] font-extrabold text-[#6F5C43] tabular-nums-latin"
            >
              <ResourceIcon resource={res} className="w-3.5 h-3.5 shrink-0" />
              <span>{STRINGS.resources[res]}</span>
              <span>
                {warehouse[res] ?? 0}/{needed}
              </span>
            </span>
          ))}
        </div>
        <p className="text-[11px] font-bold leading-relaxed text-[#6F5C43]">
          الخامات دي تُطلب من المستوى ٢ — دلوقتي البناء من غيرها. من
          المستوى ٢ تجيب الناقص بأربع طرق: بناء المنتج، شراء من
          البورصة، طلب شراء في السوق، أو طلب من التحالف.
        </p>
      </div>
    );
  }

  const matCheck = checkMaterialCosts(warehouse, themeId, isDeveloper ? 2 : level);
  const missingItems: Partial<Record<TradedResourceKey, number>> = {};
  let totalMissingSilver = 0;

  for (const m of matCheck.missing) {
    const qty = Math.max(0, m.needed - m.have);
    if (qty > 0) {
      missingItems[m.resource] = qty;
      totalMissingSilver += getEffectiveBuyPrice(prices[m.resource], cubes) * qty;
    }
  }

  const firstMissing = matCheck.missing[0]?.resource ?? null;
  const producerTheme = firstMissing
    ? MATERIAL_PRODUCER_THEME[firstMissing]
    : undefined;
  const canAffordBuy = totalMissingSilver > 0 && gold * 100 >= totalMissingSilver;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center flex-wrap gap-1.5">
        {matEntries.map(([res, needed]) => {
          const have = warehouse[res] ?? 0;
          const covered = have >= needed;
          const isPicked = picked === res;
          return (
            <button
              key={res}
              type="button"
              aria-pressed={isPicked}
              aria-label={`${STRINGS.resources[res]} ${have}/${needed} — اختر طريقة الحصول`}
              onClick={(e) => {
                e.stopPropagation();
                setPicked(isPicked ? null : res);
              }}
              className={`inline-flex items-center gap-1 px-2 py-1.5 min-h-[32px] rounded-md border text-[11px] font-extrabold tabular-nums-latin active:scale-95 transition-transform ${
                isPicked
                  ? 'bg-[#14524A] border-[#14524A] text-white ring-2 ring-[#C9962E]'
                  : covered
                    ? 'bg-[#E3F3E6] border-[#9CD0A7] text-[#1E6B34]'
                    : 'bg-[#FBE2DF] border-[#E5ABA3] text-[#9E2A1F]'
              }`}
            >
              <ResourceIcon resource={res} className="w-3.5 h-3.5 shrink-0" />
              <span>{STRINGS.resources[res]}</span>
              <span>
                {have}/{needed}
              </span>
            </button>
          );
        })}
      </div>

      {picked && (() => {
        const needed = matEntries.find(([r]) => r === picked)?.[1] ?? 1;
        const have = warehouse[picked] ?? 0;
        const missingQty = Math.max(1, needed - have);
        const unitSilver = Math.max(1, Math.round(getEffectiveBuyPrice(prices[picked], cubes)));
        const producer = MATERIAL_PRODUCER_THEME[picked];
        const openReqs = materialRequests.filter(
          (r) => r.resource === picked && r.status === 'open'
        );
        const choiceCls =
          'min-h-[44px] rounded-lg border px-2 py-1.5 text-[11px] font-extrabold flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform disabled:opacity-45';
        return (
          <div className="pt-1.5 space-y-1.5" role="group" aria-label={`طرق الحصول على ${STRINGS.resources[picked]}`}>
            <div className="text-[11px] font-extrabold text-[#2B2118]">
              {STRINGS.resources[picked]} — الناقص {missingQty} · سعر البورصة {unitSilver} فضة
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" disabled={!producer || !onBuildProducer}
                onClick={(e) => { e.stopPropagation(); onBuildProducer?.(picked); }}
                className={`${choiceCls} bg-[#EFE0BC] border-[#D4B878] text-[#2B2118]`}>
                <Hammer className="w-4 h-4 text-[#8A5F12]" /> بناء
                <span className="font-semibold text-[10px]">{producer ? STRINGS.themes[producer].name : 'لا منتج معروف'}</span>
              </button>
              <button type="button" disabled={!onBuyMaterials || gold * 100 < unitSilver * missingQty}
                onClick={(e) => { e.stopPropagation(); onBuyMaterials?.({ [picked]: missingQty }); }}
                className={`${choiceCls} bg-[#14524A] border-[#14524A] text-white`}>
                <ShoppingBag className="w-4 h-4 text-[#F2CA6B]" /> شراء من البورصة
                <span className="font-semibold text-[10px] tabular-nums-latin">{unitSilver * missingQty} فضة</span>
              </button>
              <button type="button" disabled={!onPublishMaterialRequest || gold * 100 < unitSilver * missingQty}
                onClick={(e) => { e.stopPropagation(); onPublishMaterialRequest?.('market', picked, missingQty); }}
                className={`${choiceCls} bg-[#FDF8EC] border-[#C9962E] text-[#2B2118]`}>
                <Megaphone className="w-4 h-4 text-[#8A5F12]" /> نشر طلب شراء في السوق
                <span className="font-semibold text-[10px]">ضمان {unitSilver * missingQty} فضة</span>
              </button>
              <button type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (alliedCount > 0) onPublishMaterialRequest?.('alliance', picked, missingQty);
                  else onOpenAlliance?.();
                }}
                className={`${choiceCls} bg-[#FDF8EC] border-[#14524A] text-[#14524A]`}>
                <Handshake className="w-4 h-4" /> طلب من التحالف
                <span className="font-semibold text-[10px]">{alliedCount > 0 ? `طلب مسجل — التنفيذ على الحليف (${alliedCount})` : 'لا حليف بعد — افتح السفارات'}</span>
              </button>
            </div>
            {openReqs.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#F4E7C8] border border-[#E3D3AC] px-2 py-1.5 text-[11px] font-bold text-[#2B2118]">
                <span>{r.channel === 'market' ? 'طلب سوق مفتوح — هيتنفذ لما يتوفر مخزون خاص يكفي' : 'طلب تحالف مسجل — مستني تنفيذ الحليف، مش تسليم مضمون'} · {r.quantity} · ضمان {r.escrowSilver} فضة</span>
                <button type="button" aria-label="إلغاء الطلب واسترداد الضمان"
                  onClick={(e) => { e.stopPropagation(); onCancelMaterialRequest?.(r.id); }}
                  className="inline-flex items-center gap-0.5 rounded-md bg-white/70 px-1.5 py-1 text-[10px] font-extrabold text-[#9E2A1F]">
                  <X className="w-3 h-3" /> إلغاء
                </button>
              </div>
            ))}
          </div>
        );
      })()}

      {showActions && !matCheck.ok && (
        <div className="pt-1 space-y-1.5">
          {onBuyMaterials && (
            <button
              type="button"
              disabled={!canAffordBuy}
              onClick={(e) => {
                e.stopPropagation();
                onBuyMaterials(missingItems);
              }}
              className="w-full py-1.5 px-2 rounded-lg bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-50 text-white text-[11px] font-extrabold flex items-center justify-between gap-1.5 transition-colors"
            >
              <span className="flex items-center gap-1 min-w-0 truncate">
                <ShoppingBag className="w-3.5 h-3.5 shrink-0 text-[#F2CA6B]" />
                <span className="truncate">اشترِ الناقص من البورصة</span>
              </span>
              <span className="inline-flex items-center gap-0.5 text-[#F2CA6B] shrink-0 tabular-nums-latin">
                <Coins className="w-3 h-3" />
                <span>{totalMissingSilver} فضة</span>
              </span>
            </button>
          )}

          {firstMissing && producerTheme && onBuildProducer && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onBuildProducer(firstMissing);
              }}
              className="w-full py-1.5 px-2 rounded-lg bg-[#EFE0BC] hover:bg-[#E5CF9D] border border-[#D4B878] text-[#2B2118] text-[11px] font-extrabold flex items-center justify-center gap-1 transition-colors"
            >
              <Hammer className="w-3.5 h-3.5 shrink-0 text-[#8A5F12]" />
              <span>ابنِ منتج الناقص</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
