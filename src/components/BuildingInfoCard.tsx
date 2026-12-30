// Noor Al-Shaab — Building info card (owner 2026-12-05 21:25).
// A read-only «؟» card shown BEFORE purchase. It NEVER starts placement
// and NEVER spends anything: it renders from getBuildingInfo (real
// definitions) + the live derived price, and its only action is close.
// One panel at a time: App closes the build sheet (and any scene panel)
// when the card opens, and restores the build sheet when it closes.
import { Coins, HelpCircle, X } from 'lucide-react';
import {
  buildingPriceLinesAr,
  buildingSellsLinesAr,
  getBuildingInfo,
  type BuildingWageContext,
} from '../game/buildingInfo';
import { formatGoldAmountAr } from '../game/silver';
import { derivedBuildCost, PRICE_LAW_BAND } from '../game/pricing';
import { STRINGS } from '../game/strings';
import {
  citizensCountAr,
  gravesCountAr,
  pointsCountAr,
  secondsCountAr,
  unitsCountAr,
} from '../game/countNounAr';
import type { ChainResourceKey, PriceMap, ResourceKey, ThemeId } from '../game/types';
import { ThemeIcon } from './ResourceIcon';

// meal/drink have no STRINGS.resources entry (they are chain goods, not
// bourse goods) — their names come from the game's own summaries
// («2 وجبة»، «2 مشروب» in STRINGS.themes.restaurant/cafe).
const CHAIN_GOOD_NAMES: Partial<Record<ResourceKey | ChainResourceKey, string>> = {
  meal: 'وجبة',
  drink: 'مشروب',
};

function resourceName(r: ResourceKey | ChainResourceKey): string {
  return (
    (STRINGS.resources as Partial<Record<string, string>>)[r] ??
    CHAIN_GOOD_NAMES[r] ??
    r
  );
}

function splitDifference(difference: string): string[] {
  const parts = difference.split('\n');
  return parts.map((p) => p.trim()).filter((p) => p.length > 0);
}

export function BuildingInfoCard({
  themeId,
  prices,
  wageContext,
  onClose,
}: {
  themeId: ThemeId;
  prices: PriceMap;
  wageContext?: BuildingWageContext;
  onClose: () => void;
}) {
  const info = getBuildingInfo(themeId, wageContext);

  // V3.371: no Escape listener here — App owns Escape once, so one
  // press closes one layer and never restores the menu behind it.

  if (!info) return null;
  const currentPrice = derivedBuildCost(themeId, prices);
  const materials = Object.entries(info.materialCosts).filter(
    ([, amount]) => (amount ?? 0) > 0,
  );
  const differenceParts = info.difference ? splitDifference(info.difference) : [];
  const priceLines = buildingPriceLinesAr(
    currentPrice,
    info.cost,
    PRICE_LAW_BAND.lo,
    PRICE_LAW_BAND.hi,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/50"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`معلومات عن ${info.name}`}
        onClick={(e) => e.stopPropagation()}
        data-ui="building-panel" className="game-panel w-full max-w-[340px] max-h-[min(78dvh,calc(100dvh-152px))] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div data-ui="building-hero" className="game-hero m-2 mb-0 flex items-center justify-between px-3 py-2.5 shrink-0">
          <div className="flex items-center gap-2 text-white min-w-0">
            <div className="w-11 h-11 rounded-full bg-[#F2CA6B] text-[#14524A] flex items-center justify-center shadow shrink-0">
              <ThemeIcon themeId={themeId} className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold line-clamp-2 break-words">{info.name}</h2>
              <p className="text-xs font-bold text-white/85">
                {STRINGS.footprint[info.footprint]} ·{' '}
                {info.unlockLevel === 1 ? 'المستوى 1' : 'المستوى 2'}
                {info.rockyOnly ? ' · أرض صخرية فقط' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={STRINGS.modals.close}
            className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto parchment-scroll px-3 py-2.5 space-y-2.5 text-right">
          <p className="text-xs font-bold leading-6 text-[#2B2118] whitespace-pre-line">{info.summary}</p>

          {/* Full cost */}
          <section className="rounded-xl bg-[#F8EED8] border border-[#E3D3AC] p-2.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2B2118]">
              <Coins className="w-3.5 h-3.5 text-[#C9962E] shrink-0" />
              <span>التكلفة الكاملة</span>
            </div>
            <p className="text-xs font-bold leading-5 text-[#4F3F2B]">
              <span className="tabular-nums-latin">{info.cost}</span> ذهب أساس
              {materials.length > 0 && (
                <>
                  {' + '}
                  {materials
                    .map(([res, amount]) => `${unitsCountAr(amount)} ${resourceName(res as ResourceKey)}`)
                    .join('، ')}
                </>
              )}
              {materials.length === 0 && ' — لا يحتاج مواد بناء'}
            </p>
            <p className="text-xs font-bold leading-5 text-[#14524A]">وقت البناء: فورًا عند الوضع</p>
            <p className="text-xs font-bold leading-5 text-[#14524A]">وقت البناء: فورًا عند الوضع</p>
            <p className="text-xs font-bold leading-5 text-[#14524A]">وقت البناء: فورًا عند الوضع</p>
            <p className="text-xs font-bold leading-5 text-[#6F5C43] tabular-nums-latin">
              {priceLines.map((line) => (
                <span key={line} className="block">{line}</span>
              ))}
            </p>
          </section>

          {/* Workers + wage */}
          <section className="rounded-xl bg-[#F8EED8] border border-[#E3D3AC] p-2.5">
            <p className="text-xs font-bold leading-5 text-[#4F3F2B]">
              العمال:{' '}
              {info.workers === 0
                ? 'بدون عمال — لا أجور شهرية'
                : `${info.workers} ${info.workers === 1 ? 'عامل' : info.workers === 2 ? 'عاملان' : 'عمال'} × ${formatGoldAmountAr(info.wagePerWorker)}${info.monthlyPremium ? ' + علاوة شهرية' : ''} = ${formatGoldAmountAr(info.monthlyWage)} شهريًا`}
            </p>
          </section>

          {/* Production flow */}
          {info.output ? (
            <section className="rounded-xl bg-[#F8EED8] border border-[#E3D3AC] p-2.5 space-y-1">
              <p className="text-xs font-extrabold text-[#2B2118]">الإنتاج</p>
              <p className="text-xs font-bold leading-5 text-[#4F3F2B]">
                يدخل:{' '}
                {info.inputs.length > 0
                  ? info.inputs
                      .map((i) => `${i.alternative ? ' أو ' : ''}${unitsCountAr(i.amount)} ${resourceName(i.resource)}`)
                      .join(' + ').replace(' +  أو ', ' أو ')
                  : 'لا يحتاج مدخلات'}
              </p>
              <p className="text-xs font-bold leading-5 text-[#4F3F2B]">
                يخرج: {unitsCountAr(info.output.amount)} {resourceName(info.output.resource)}
                {info.cycleSeconds !== null && ` كل ${secondsCountAr(info.cycleSeconds)}`}
              </p>
              {info.flowNote && (
                <p className="text-xs font-bold leading-5 text-[#6F5C43]">{info.flowNote.split('\n').map((l, i) => <span key={i} className="block">{l}</span>)}</p>
              )}
            </section>
          ) : (
            <section className="rounded-xl bg-[#F8EED8] border border-[#E3D3AC] p-2.5 space-y-1">
              <p className="text-xs font-extrabold text-[#2B2118]">ماذا يقدّم</p>
              {info.sells && (
                <p className="text-xs font-bold leading-5 text-[#4F3F2B]">
                  {buildingSellsLinesAr(info.sells).map((line) => (
                    <span key={line} className="block">{line}</span>
                  ))}
                </p>
              )}
              {info.plainNote && (
                <p className="text-xs font-bold leading-5 text-[#4F3F2B]">{info.plainNote}</p>
              )}
              {!info.sells && !info.plainNote && (
                <p className="text-xs font-bold leading-5 text-[#4F3F2B]">
                  لا ينتج سلعة — أثره في الأسطر التالية.
                </p>
              )}
              {info.flowNote && (
                <p className="text-xs font-bold leading-5 text-[#6F5C43]">{info.flowNote.split('\n').map((l, i) => <span key={i} className="block">{l}</span>)}</p>
              )}
            </section>
          )}

          {/* Capacity rows */}
          {info.shelters !== null && (
            <p className="text-xs font-bold leading-5 text-[#4F3F2B]">
              يؤوي: {info.shelters === 0 ? 'لا يؤوي أحداً' : `${citizensCountAr(info.shelters)}`}
            </p>
          )}
          {info.storageCapacityKg !== null && (
            <>
              <p className="text-xs font-bold leading-5 text-[#4F3F2B]">
                سعة التخزين: {info.storageCapacityKg} كجم / {info.storageCapacityLitres} لتر — لكل سلعة وزن وحجم
              </p>
              <p className="text-xs font-bold leading-5 text-[#4F3F2B]">يخدم محلات مالكه فقط</p>
              {themeId === 'warehouse_bldg' && (
                <p className="text-xs font-bold leading-5 text-[#4F3F2B]">ما بيرفعش سعة المركزي 3000 وحدة لكل خامة</p>
              )}
            </>
          )}
          {info.graves !== null && (
            <p className="text-xs font-bold leading-5 text-[#4F3F2B]">
              قبور: {gravesCountAr(info.graves)} في القطعة الواحدة
            </p>
          )}
          {info.entertainment !== null && (
            <p className="text-xs font-bold leading-5 text-[#4F3F2B]">
              ترفيه: +{pointsCountAr(info.entertainment)} لرضا المملكة
              {info.entertainmentNote ? ` — ${info.entertainmentNote}` : ''}
            </p>
          )}
          {info.kingdomEffects.length > 0 && (
            <section className="rounded-xl bg-[#F8EED8] border border-[#E3D3AC] p-2.5 space-y-1">
              <p className="text-xs font-extrabold text-[#2B2118]">أثر على المملكة كلها</p>
              {info.kingdomEffects.map((effect, i) => (
                <p key={i} className="text-xs font-bold leading-5 text-[#4F3F2B]">
                  • {effect}
                </p>
              ))}
            </section>
          )}

          {/* Difference line */}
          {differenceParts.length > 0 && (
            <section className="rounded-xl bg-[#EAF3EE] border border-[#9DBFA8] p-2.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#14524A]">
                <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                <span>الفرق بينه وبين غيره</span>
              </div>
              {differenceParts.map((part, i) => (
                <p key={i} className="text-xs font-bold leading-6 text-[#2B2118]">
                  {part}
                </p>
              ))}
            </section>
          )}
        </div>

        {/* Footer — read-only: close only, never placement, never spend */}
        <div className="shrink-0 px-3 py-2.5 bg-[#F4E7C8] border-t border-[#E3D3AC] space-y-1.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-11 py-2 rounded-xl bg-[#14524A] text-white text-xs font-extrabold hover:bg-[#1B685E] transition-colors"
          >
            فهمت — إغلاق
          </button>
          <p className="text-xs font-bold text-center text-[#6F5C43]">
            فتح هذه البطاقة لا يبدأ البناء ولا يخصم شيئاً
          </p>
        </div>
      </div>
    </div>
  );
}
