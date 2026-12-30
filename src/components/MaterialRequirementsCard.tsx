import { Coins, Hammer, Handshake, Megaphone, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import {
  materialBuyAllBlockLineAr,
  materialRequirementsView,
} from '../game/materialRequirements';
import { formatSilverAr } from '../game/silver';
import { alliesCountAr, unitsCountAr, unitsObjectCountAr } from '../game/countNounAr';
import { STRINGS } from '../game/strings';
import type {
  Citizen,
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
  citizens?: readonly Citizen[];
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
  citizens,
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

  const view = materialRequirementsView({
    themeId, level, isDeveloper, warehouse, gold, prices, cubes, citizens,
    materialRequests, alliedCount,
  });
  const matEntries = view.entries.map(
    (e) => [e.resource, e.needed] as [TradedResourceKey, number]);

  if (matEntries.length === 0) return null;

  // V3.402 owner law: card face is name/cost/material chips only —
  // the explanation wall is folded behind «تفاصيل الخامات», closed
  // by default, never deleted.
  // V3.3295 owner: details hide in «؟» inside «؟» — first «؟»
  // short precise lines only, inner «؟» opens every detail.
  const honestyCard = (
    <details data-ui="material-panel" className="game-panel px-2.5 py-1.5">
      <summary aria-label="تفاصيل مختصرة" className="min-h-11 flex items-center cursor-pointer text-base font-extrabold text-[#8A5F12]">
        ؟
      </summary>
      <div className="mt-1.5 space-y-1">
        {view.linesAr.slice(0, 1).map((line) => (
          <div key={line} className="text-xs font-semibold text-[#6F5528]">
            {line}
          </div>
        ))}
        <details data-ui="material-panel-full">
          <summary aria-label="كل التفاصيل" className="min-h-11 flex items-center cursor-pointer text-base font-extrabold text-[#8A5F12]">
            ؟ تفاصيل الخامات كلها
          </summary>
          <div className="mt-1.5 space-y-1">
            {view.linesAr.map((line) => (
              <div key={line} className="text-xs font-semibold text-[#6F5528]">
                {line}
              </div>
            ))}
          </div>
        </details>
      </div>
    </details>
  );

  // V3.293/V3.366: a level-1 player sees the card and the four
  // routes before they open — the chip is a real BUTTON that
  // opens the choice (Instinct: «الطوب 0/1» pressed and nothing
  // opened; market/alliance were explanation text with no
  // button). Every route is a button: build-producer routes to
  // its place now; bourse/market/alliance-request declare their
  // level-2 lock BEFORE any press. Materials are not required
  // (and nothing is deducted) until level 2.
  if (level < 2 && !isDeveloper) {
    const choiceCls =
      'min-h-[44px] rounded-lg border px-2 py-1.5 text-xs font-extrabold flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform disabled:opacity-45';
    const pickedEntry = picked
      ? view.entries.find((e) => e.resource === picked) : undefined;
    return (
      <div className="space-y-1.5" role="group" aria-label="خامات البناء">
        {honestyCard}
        <div className="flex items-center flex-wrap gap-1.5">
          {matEntries.map(([res, needed]) => {
            const isPicked = picked === res;
            return (
              <button
                key={res}
                type="button"
                aria-pressed={isPicked}
                aria-label={`${STRINGS.resources[res]} ${unitsCountAr(warehouse[res] ?? 0)} من ${unitsObjectCountAr(needed)} — اختر طريقة الحصول`}
                onClick={(e) => {
                  e.stopPropagation();
                  setPicked(isPicked ? null : res);
                }}
                className={`inline-flex items-center gap-1 px-2 py-1.5 min-h-[44px] rounded-md border text-xs font-extrabold tabular-nums-latin active:scale-95 transition-transform ${
                  isPicked
                    ? 'bg-[#14524A] border-[#14524A] text-white ring-2 ring-[#C9962E]'
                    : 'border-[#E3D3AC] bg-[#FDF8EC] text-[#6F5C43]'
                }`}
              >
                <ResourceIcon resource={res} className="w-3.5 h-3.5 shrink-0" />
                <span>{STRINGS.resources[res]}</span>
                <span>
                  {unitsCountAr(warehouse[res] ?? 0)} من {unitsObjectCountAr(needed)}
                </span>
              </button>
            );
          })}
        </div>
        {picked && pickedEntry && (
          <div className="pt-1.5 space-y-1.5" role="group" aria-label={`طرق الحصول على ${STRINGS.resources[picked]}`}>
            <div className="text-xs font-extrabold text-[#2B2118]">
              <span className="block">{STRINGS.resources[picked]} — عندك {unitsCountAr(pickedEntry.have)}</span>
              <span className="block">المطلوب من المستوى 2 {unitsCountAr(pickedEntry.needed)}{pickedEntry.missing > 0 ? `، الناقص ${unitsCountAr(pickedEntry.missing)}` : '، مغطاة'}</span>
              <span className="block">دلوقتي البناء من غيرها ومفيش خصم</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" disabled={!pickedEntry.producer || !onBuildProducer}
                onClick={(e) => { e.stopPropagation(); onBuildProducer?.(picked); }}
                className={`${choiceCls} bg-[#EFE0BC] border-[#D4B878] text-[#2B2118]`}>
                <Hammer className="w-4 h-4 text-[#8A5F12]" /> بناء المنتج
                <span className="font-semibold text-xs">{pickedEntry.producer ? STRINGS.themes[pickedEntry.producer].name : 'لا منتج معروف'}</span>
              </button>
              <button type="button" disabled
                className={`${choiceCls} bg-[#14524A] border-[#14524A] text-white`}>
                <ShoppingBag className="w-4 h-4 text-[#F2CA6B]" /> شراء من البورصة
                <span className="font-semibold text-xs">مقفول — يفتح من المستوى 2</span>
              </button>
              <button type="button" disabled
                className={`${choiceCls} bg-[#FDF8EC] border-[#C9962E] text-[#2B2118]`}>
                <Megaphone className="w-4 h-4 text-[#8A5F12]" /> نشر طلب شراء في السوق
                <span className="font-semibold text-xs">مقفول — يفتح من المستوى 2</span>
              </button>
              <button type="button" disabled={alliedCount > 0 || !onOpenAlliance}
                onClick={(e) => { e.stopPropagation(); onOpenAlliance?.(); }}
                className={`${choiceCls} bg-[#FDF8EC] border-[#14524A] text-[#14524A]`}>
                <Handshake className="w-4 h-4" /> طلب من حليفك
                <span className="font-semibold text-xs">{alliedCount > 0 ? 'طلب الحليف يفتح من المستوى 2' : 'لا حليف بعد — افتح السفارات'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const missingItems: Partial<Record<TradedResourceKey, number>> = {};
  for (const e of view.entries) {
    if (e.missing > 0) missingItems[e.resource] = e.missing;
  }
  const totalMissingSilver = view.totalBuySilver;
  const firstMissingEntry = view.entries.find((e) => e.missing > 0);
  const firstMissing = firstMissingEntry?.resource ?? null;
  const producerTheme = firstMissingEntry?.producer;
  const canAffordBuy = view.canAffordBuyAll && view.fitsAllStorage;

  return (
    <div className="space-y-1.5">
      {honestyCard}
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
              aria-label={`${STRINGS.resources[res]} ${unitsCountAr(have)} من ${unitsObjectCountAr(needed)} — اختر طريقة الحصول`}
              onClick={(e) => {
                e.stopPropagation();
                setPicked(isPicked ? null : res);
              }}
              className={`inline-flex items-center gap-1 px-2 py-1.5 min-h-[44px] rounded-md border text-xs font-extrabold tabular-nums-latin active:scale-95 transition-transform ${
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
                {unitsCountAr(have)} من {unitsObjectCountAr(needed)}
              </span>
            </button>
          );
        })}
      </div>

      {picked && (() => {
        const entry = view.entries.find((e) => e.resource === picked);
        const needed = entry?.needed ?? 1;
        const have = entry?.have ?? 0;
        const missingQty = entry?.missing ?? 0;
        const producer = entry?.producer;
        const openReqs = materialRequests.filter(
          (r) => r.resource === picked && r.status === 'open'
        );
        const choiceCls =
          'min-h-[44px] rounded-lg border px-2 py-1.5 text-xs font-extrabold flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform disabled:opacity-45';
        return (
          <div className="pt-1.5 space-y-1.5" role="group" aria-label={`طرق الحصول على ${STRINGS.resources[picked]}`}>
            <div className="text-xs font-extrabold text-[#2B2118]">
              {missingQty === 0 ? (
                <>
                  <span className="block">{STRINGS.resources[picked]} مغطاة — عندك {unitsCountAr(have)} والمطلوب {unitsCountAr(needed)}</span>
                  <span className="block">مفيش ناقص ولا طريق شراء لازم</span>
                </>
              ) : (
                <>
                  <span className="block">{STRINGS.resources[picked]} — الناقص {unitsCountAr(missingQty)}</span>
                  <span className="block">سعر البورصة {formatSilverAr(entry?.unitBuySilver ?? 0)} · مساحة {unitsCountAr(entry?.storageHeadroom ?? 0)}</span>
                </>
              )}
            </div>
            {missingQty > 0 && (
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" disabled={!producer || !onBuildProducer}
                onClick={(e) => { e.stopPropagation(); onBuildProducer?.(picked); }}
                className={`${choiceCls} bg-[#EFE0BC] border-[#D4B878] text-[#2B2118]`}>
                <Hammer className="w-4 h-4 text-[#8A5F12]" /> بناء
                <span className="font-semibold text-xs">{producer ? STRINGS.themes[producer].name : 'لا منتج معروف'}</span>
              </button>
              <button type="button" disabled={!onBuyMaterials || !entry?.fitsStorage || view.treasurySilver < (entry?.buySilver ?? 0)}
                onClick={(e) => { e.stopPropagation(); onBuyMaterials?.({ [picked]: missingQty }); }}
                className={`${choiceCls} bg-[#14524A] border-[#14524A] text-white`}>
                <ShoppingBag className="w-4 h-4 text-[#F2CA6B]" /> شراء من البورصة
                <span className="font-semibold text-xs tabular-nums-latin">{!entry?.fitsStorage ? 'مساحة التخزين ما تكفيش' : view.treasurySilver < (entry?.buySilver ?? 0) ? `خزينتك ما تكفيش ${formatSilverAr(entry?.buySilver ?? 0)}` : formatSilverAr(entry?.buySilver ?? 0)}</span>
              </button>
              <button type="button" disabled={!onPublishMaterialRequest || !entry?.fitsStorage || view.treasurySilver < (entry?.requestSilver ?? 0)}
                onClick={(e) => { e.stopPropagation(); onPublishMaterialRequest?.('market', picked, missingQty); }}
                className={`${choiceCls} bg-[#FDF8EC] border-[#C9962E] text-[#2B2118]`}>
                <Megaphone className="w-4 h-4 text-[#8A5F12]" /> نشر طلب شراء في السوق
                <span className="font-semibold text-xs">{!entry?.fitsStorage ? 'مساحة التخزين ما تكفيش' : view.treasurySilver < (entry?.requestSilver ?? 0) ? `خزينتك ما تكفيش ضمان ${formatSilverAr(entry?.requestSilver ?? 0)}` : `ضمان ${formatSilverAr(entry?.requestSilver ?? 0)}`}</span>
              </button>
              <button type="button" disabled={alliedCount > 0 && (!onPublishMaterialRequest || view.treasurySilver < (entry?.requestSilver ?? 0))}
                onClick={(e) => {
                  e.stopPropagation();
                  if (alliedCount > 0) onPublishMaterialRequest?.('alliance', picked, missingQty);
                  else onOpenAlliance?.();
                }}
                className={`${choiceCls} bg-[#FDF8EC] border-[#14524A] text-[#14524A]`}>
                <Handshake className="w-4 h-4" /> طلب من حليفك
                <span className="font-semibold text-xs">{alliedCount > 0 ? (view.treasurySilver < (entry?.requestSilver ?? 0) ? `خزينتك ما تكفيش ضمان ${formatSilverAr(entry?.requestSilver ?? 0)}` : `طلب مسجل — التنفيذ على الحليف (${alliesCountAr(alliedCount)})`) : 'لا حليف بعد — افتح السفارات'}</span>
              </button>
            </div>
            )}
            {openReqs.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#F4E7C8] border border-[#E3D3AC] px-2 py-1.5 text-xs font-bold text-[#2B2118]">
                <span>
                  <span className="block">{r.channel === 'market' ? 'طلب سوق مفتوح' : 'طلب حليف مسجل'}</span>
                  <span className="block">{r.channel === 'market' ? 'هيتنفذ لما يتوفر مخزون خاص يكفي ومساحة تخزين تستوعبه' : 'مستني تنفيذ الحليف، مش تسليم مضمون'}</span>
                  <span className="block">{unitsCountAr(r.quantity)} · ضمان {formatSilverAr(r.escrowSilver)}</span>
                </span>
                <button type="button" aria-label="إلغاء الطلب واسترداد الضمان"
                  onClick={(e) => { e.stopPropagation(); onCancelMaterialRequest?.(r.id); }}
                  className="min-h-11 inline-flex items-center gap-0.5 rounded-xl bg-white/70 px-2 py-1 text-xs font-extrabold text-[#9E2A1F]">
                  <X className="w-3 h-3" /> إلغاء
                </button>
              </div>
            ))}
          </div>
        );
      })()}

      {showActions && view.missingTypes > 0 && (
        <div className="pt-1 space-y-1.5">
          {onBuyMaterials && (
            <button
              type="button"
              disabled={!canAffordBuy}
              onClick={(e) => {
                e.stopPropagation();
                onBuyMaterials(missingItems);
              }}
              className="min-h-11 w-full py-1.5 px-2 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-50 text-white text-xs font-extrabold flex items-center justify-between gap-1.5 transition-colors"
            >
              <span className="flex items-center gap-1 min-w-0 truncate">
                <ShoppingBag className="w-3.5 h-3.5 shrink-0 text-[#F2CA6B]" />
                <span className="truncate">اشترِ الناقص من البورصة</span>
              </span>
              <span className="inline-flex items-center gap-0.5 text-[#F2CA6B] shrink-0 tabular-nums-latin">
                <Coins className="w-3 h-3" />
                <span>{formatSilverAr(totalMissingSilver)}</span>
              </span>
            </button>
          )}
          {onBuyMaterials && materialBuyAllBlockLineAr(view) && (
            <p className="text-xs font-bold text-[#8A5F12] tabular-nums-latin">
              {materialBuyAllBlockLineAr(view)}
            </p>
          )}

          {firstMissing && producerTheme && onBuildProducer && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onBuildProducer(firstMissing);
              }}
              className="min-h-11 w-full py-1.5 px-2 rounded-xl bg-[#EFE0BC] hover:bg-[#E5CF9D] border border-[#D4B878] text-[#2B2118] text-xs font-extrabold flex items-center justify-center gap-1 transition-colors"
            >
              <Hammer className="w-3.5 h-3.5 shrink-0 text-[#8A5F12]" />
              <span>جهّز بناء منتج الناقص</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
