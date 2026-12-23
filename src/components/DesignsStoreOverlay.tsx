// World-placement fix (2026-12-05) — «صندوق الماس» (Diamond & Designs
// Store). The designs system finally has its own home: this overlay is
// opened by tapping the store's own building beside the palace (one
// tap from the play screen), NOT from inside the palace offices where
// it used to sit as one more tab over a single stacked pile of rows.
//
// Presentation law (owner, 2026-12-05): a real skins showcase like the
// big games — organized on TWO axes, never one pile:
//   • «حسب الحضارة» — pick a civilization package, then its designs as
//     visual cards in a grid;
//   • «حسب المبنى» — pick a building, then every design that exists
//     for it across the packages, side by side.
// Every card reads its truth from the registry and the persisted
// selection: the «building — package» name, the design tier derived in
// themePackages.getDesignTier, the owned / locked / equipped state,
// the real price label, and the game's own live-world preview (a
// throwaway selection, never saved). Nothing here invents a skin, a
// price or a mechanic: packages and variants come from PACKAGE_IDS /
// THEME_PACKAGES, so a future Greek / Roman / Islamic / Ice / Fire
// package appears here automatically the day its data lands.

import { useEffect, useState } from 'react';
import { Check, Eye, Gem, X } from 'lucide-react';
import type { GameState } from '../game/types';
import { STRINGS } from '../game/strings';
import { diamondsCountAr } from '../game/countNounAr';
import {
  DESIGN_TIER_LABELS_AR,
  GROUND_SKIN_NAMES_AR,
  PACKAGE_COVERED_THEMES,
  PACKAGE_IDS,
  SKINS_STORE_INTRO_CARD,
  THEME_PACKAGES,
  buildPackagePreviewSelection,
  buildPiecePreviewSelection,
  getDesignTier,
  getPackagePriceLabelAr,
  TESTING_FREE,
  getPackageVariantDisplayName,
  isCompletePackageApplied,
  isPackageOwned,
  resolveBuildingPackage,
  resolveGroundSkinId,
  resolveOutfitPaletteId,
  type DesignTier,
  type PackageId,
  type VisualSelection,
} from '../game/themePackages';
import { resolveSkinPriceDiamonds, type PricingConfig } from '../game/adminConsole';
import { diamondBalanceView } from '../game/diamondBalance';
import type { ThemeId } from '../game/types';
import { IntroCardBlock } from './PalaceOfficesOverlay';

// Same seen-key the store used inside the palace, so a player who
// already dismissed the intro there is not lectured again here.
const STORE_INTRO_SEEN_KEY = 'noor-skins-store-intro-seen-v1';

const TIER_CHIP_CLASSES: Record<DesignTier, string> = {
  legendary:
    'bg-[#F8E7C1] border-[#C9962E] text-[#7D530D]',
  epic: 'bg-[#E4E0F5] border-[#9A8FD0] text-[#463C8F]',
  original: 'bg-[#EFE9DC] border-[#C9BEA9] text-[#6F5C43]',
};

interface DesignsStoreOverlayProps {
  state: GameState;
  onClose: () => void;
  onApplyPackage?: (packageId: PackageId) => void;
  onSetBuildingVariant?: (themeId: ThemeId, packageId: PackageId) => void;
  onClaimPackage?: (packageId: PackageId) => void;
  /** V3.2094: package-card press event (select only). */
  onSelectPackage?: (packageId: PackageId) => void;
  /** Round 3 preview: a throwaway selection shown in the world, never saved. */
  previewSelection?: VisualSelection | null;
  onSetPreview?: (selection: VisualSelection | null) => void;
  /** Admin pricing config (adminConfig/pricing, read at load): overrides win over built-in package prices. */
  pricingConfig?: PricingConfig | null;
  /** V3.887: search press asks for a showcase axis by its face
   *  name («حسب الحضارة»/«حسب المبنى»); nonce makes a repeat
   *  press on the same axis land again. */
  openAxisRequest?: { axis: 'package' | 'building'; nonce: number } | null;
}

function DesignCard({
  state,
  packageId,
  themeId,
  previewSelection,
  onSetPreview,
  onSetBuildingVariant,
}: {
  state: GameState;
  packageId: PackageId;
  themeId: ThemeId;
  previewSelection?: VisualSelection | null;
  onSetPreview?: (selection: VisualSelection | null) => void;
  onSetBuildingVariant?: (themeId: ThemeId, packageId: PackageId) => void;
}) {
  const selection = state.visualSelection;
  const tier = getDesignTier(packageId, themeId);
  if (tier === null) return null;
  const owned = isPackageOwned(selection, packageId);
  const equippedHere = resolveBuildingPackage(selection, themeId) === packageId;
  const previewing = previewSelection != null;
  const isPiecePreviewed =
    previewing &&
    previewSelection.packageId === selection.packageId &&
    previewSelection.overrides[themeId] === packageId;

  return (
    <div
      className={`min-w-0 p-2.5 rounded-xl border space-y-2 ${
        equippedHere
          ? 'bg-[#FDF8EC] border-[#C9962E]'
          : 'bg-[#FDF8EC] border-[#E3D3AC]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="min-w-0 text-xs font-extrabold text-[#2B2118] leading-snug break-words">
          {getPackageVariantDisplayName(packageId, themeId)}
        </span>
        <span
          className={`px-1.5 py-0.5 rounded-md border text-xs font-extrabold whitespace-nowrap ${TIER_CHIP_CLASSES[tier]}`}
        >
          {DESIGN_TIER_LABELS_AR[tier]}
        </span>
      </div>

      <div>
        <span
          className={`inline-block max-w-full break-words px-1.5 py-0.5 rounded-md border text-xs font-extrabold ${
            equippedHere
              ? 'bg-[#E0EFEF] border-[#8EC5C0] text-[#14524A]'
              : owned
                ? 'bg-[#F1E8CF] border-[#DFC996] text-[#7D530D]'
                : 'bg-[#EFE9DC] border-[#C9BEA9] text-[#6F5C43]'
          }`}
        >
          {equippedHere
            ? 'مُفعّل على هذا المبنى الآن'
            : owned
              ? 'في ممتلكاتك — غير مُفعّل هنا'
              : `غير مملوك — ${getPackagePriceLabelAr(THEME_PACKAGES[packageId])}`}
        </span>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          disabled={!onSetPreview}
          onClick={() =>
            isPiecePreviewed
              ? onSetPreview?.(null)
              : onSetPreview?.(
                  buildPiecePreviewSelection(selection, themeId, packageId)
                )
          }
          className="min-h-11 max-w-full whitespace-normal break-words leading-snug px-3 py-1 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-xs font-extrabold transition-colors"
        >
          {isPiecePreviewed ? 'إنهاء المعاينة' : 'معاينة في المملكة'}
        </button>
        {owned && !equippedHere && (
          <button
            type="button"
            disabled={!onSetBuildingVariant}
            onClick={() => onSetBuildingVariant?.(themeId, packageId)}
            className="min-h-11 max-w-full whitespace-normal break-words leading-snug px-3 py-1 rounded-lg bg-[#C9962E] hover:bg-[#B5851F] text-white text-xs font-extrabold transition-colors"
          >
            تفعيل على هذا المبنى
          </button>
        )}
        {equippedHere && (
          <span className="flex items-center gap-1 text-xs font-extrabold text-[#14524A]">
            <Check className="w-3.5 h-3.5" />
            يظهر الآن في مملكتك
          </span>
        )}
      </div>
    </div>
  );
}

export function DesignsStoreOverlay({
  state,
  onClose,
  onApplyPackage,
  onSetBuildingVariant,
  onClaimPackage,
  onSelectPackage,
  previewSelection,
  onSetPreview,
  pricingConfig = null,
  openAxisRequest,
}: DesignsStoreOverlayProps) {
  const selection = state.visualSelection;
  const previewing = previewSelection != null;
  const [axis, setAxis] = useState<'package' | 'building'>('package');
  // V3.887: a search result for a showcase axis opens the store
  // on that axis, not wherever the player last left it.
  // V3.2433: setting the axis alone never showed it in
  // landscape — the axis row sits below the 7-line balance
  // card (depth 206.5 vs body window 150 at 844x390; portrait
  // window 604 sound), so search «يفتح المحور» landed on the
  // balance card with the active axis below the fold. Land ON
  // the axis row, delayed 60ms like people-filter V3.2431 so
  // the applied axis/list height settles first. Manual axis
  // presses only setAxis and keep place. App clears the
  // request on close, so a manual reopen starts at top.
  useEffect(() => {
    if (!openAxisRequest) return;
    setAxis(openAxisRequest.axis);
    const t = setTimeout(() => {
      document.getElementById('designs-axis-section')?.scrollIntoView({ block: 'start' });
    }, 60);
    return () => clearTimeout(t);
  }, [openAxisRequest]);
  const [selectedPackageId, setSelectedPackageId] = useState<PackageId>(
    selection.packageId
  );
  const [selectedThemeId, setSelectedThemeId] = useState<ThemeId>('palace');

  const endPreview = () => onSetPreview?.(null);

  const selectedPkg = THEME_PACKAGES[selectedPackageId];
  const selectedOwned = isPackageOwned(selection, selectedPackageId);
  const selectedIsKingdom = selection.packageId === selectedPackageId;
  const selectedFullyApplied =
    selectedIsKingdom && Object.keys(selection.overrides).length === 0;
  const selectedPreviewed =
    previewing &&
    previewSelection.packageId === selectedPackageId &&
    Object.keys(previewSelection.overrides).length === 0;

  // Buildings that carry at least one design anywhere (the base package
  // covers every covered theme, so this is the covered list itself,
  // kept data-driven rather than hard-coded).
  const buildingsWithDesigns = PACKAGE_COVERED_THEMES.filter((themeId) =>
    PACKAGE_IDS.some((pid) => THEME_PACKAGES[pid].variants[themeId])
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/50"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="صندوق الماس — حزم المظهر"
        onClick={(e) => e.stopPropagation()}
        data-ui="store-panel"
        className="game-panel w-full max-w-[560px] max-h-[86dvh] max-lg:max-h-[calc(100dvh-152px)] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div data-ui="store-hero" className="game-hero m-2 mb-0 flex items-center justify-between px-4 py-3 shrink-0">
          <div className="flex items-center gap-2.5 text-white min-w-0">
            <div className="w-11 h-11 rounded-full bg-[#F2CA6B] text-[#14524A] flex items-center justify-center shadow shrink-0"><Gem className="w-6 h-6" /></div>
            <div className="min-w-0 break-words">
              <h2 className="text-base font-black">صندوق الماس</h2>
              <p className="text-xs font-bold text-white/85">
                بيت حزم المظهر المستقل — بجانب قصر الحاكم
              </p>
              <p className="text-xs font-extrabold text-[#F2CA6B]">
                الماس — رصيد وجائزة بس
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <IntroCardBlock
              card={SKINS_STORE_INTRO_CARD}
              seenKey={STORE_INTRO_SEEN_KEY}
              replayLabel="ما هو صندوق الماس؟"
              cardEndClass="end-[-50px]"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label={STRINGS.modals.close}
              className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 min-h-0 overflow-y-auto parchment-scroll p-3.5 space-y-3 text-xs">
          <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1">
            {diamondBalanceView(state.adminDiamondCredit).linesAr.map((line) => (
              <p key={line} className="text-xs font-bold text-[#4F3F2B] leading-relaxed whitespace-pre-line break-words">
                {line}
              </p>
            ))}
          </div>
          {previewing && (
            <div className="p-2.5 rounded-xl bg-[#FBF0D2] border-2 border-[#C9962E] space-y-1.5">
              <div className="flex items-center gap-1.5 font-extrabold text-[#7D530D]">
                <Eye className="w-4 h-4" />
                وضع المعاينة
              </div>
              <p className="text-xs font-bold text-[#7D530D] leading-relaxed">
                <span className="block">الشكل الذي تراه الآن معاينة مؤقتة.</span>
                <span className="block">لم يُحفظ ولم يُشترَ شيء.</span>
                <span className="block">إنهاء المعاينة يرجع شكلك المحفوظ بالضبط.</span>
              </p>
              <button
                type="button"
                onClick={endPreview}
                className="min-h-11 max-w-full whitespace-normal break-words leading-snug px-4 rounded-xl bg-[#C9962E] hover:bg-[#B5851F] text-white text-xs font-extrabold transition-colors"
              >
                إنهاء المعاينة
              </button>
            </div>
          )}

          {/* The two showcase axes */}
          <div id="designs-axis-section" className="grid grid-cols-2 gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setAxis('package')}
              aria-pressed={axis === 'package'}
              className={`min-w-0 whitespace-normal break-words leading-snug px-2.5 min-h-11 rounded-xl text-xs font-extrabold transition-colors ${
                axis === 'package'
                  ? 'bg-[#14524A] text-white shadow-sm border border-[#14524A]'
                  : 'bg-[#EFE2C2] text-[#4F3F2B] hover:bg-[#E5D3A8] border border-[#DFC996]'
              }`}
            >
              {axis === 'package' ? '✓ ' : ''}حسب الحضارة
            </button>
            <button
              type="button"
              onClick={() => setAxis('building')}
              aria-pressed={axis === 'building'}
              className={`min-w-0 whitespace-normal break-words leading-snug px-2.5 min-h-11 rounded-xl text-xs font-extrabold transition-colors ${
                axis === 'building'
                  ? 'bg-[#14524A] text-white shadow-sm border border-[#14524A]'
                  : 'bg-[#EFE2C2] text-[#4F3F2B] hover:bg-[#E5D3A8] border border-[#DFC996]'
              }`}
            >
              {axis === 'building' ? '✓ ' : ''}حسب المبنى
            </button>
          </div>

          {axis === 'package' && (
            <>
              {/* Civilization packages — the branch rail */}
              <div className="space-y-1.5">
                {PACKAGE_IDS.map((pkgId) => {
                  const pkg = THEME_PACKAGES[pkgId];
                  const owned = isPackageOwned(selection, pkgId);
                  const isKingdom = selection.packageId === pkgId;
                  const isSelected = selectedPackageId === pkgId;
                  return (
                    <button
                      key={pkgId}
                      type="button"
                      aria-label={`اضغط حزمة ${pkg.nameAr}`} data-tutorial-target="panel:diamond-referral:use"
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedPackageId(pkgId);
                        onSelectPackage?.(pkgId);
                      }}
                      className={`w-full min-w-0 text-right p-2.5 rounded-xl border space-y-1 transition-colors ${
                        isSelected
                          ? 'bg-[#FDF8EC] border-[#C9962E] shadow-sm'
                          : 'bg-[#F8EED6] border-[#E3D3AC] hover:bg-[#F3E7C6]'
                      }`}
                    >
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0 break-words font-extrabold text-[#2B2118]">
                          {isSelected ? '✓ ' : ''}{pkg.nameAr}
                        </span>
                        <span
                          className={`min-w-0 max-w-full break-words px-1.5 py-0.5 rounded-md border text-xs font-extrabold ${
                            owned
                              ? 'bg-[#E0EFEF] border-[#8EC5C0] text-[#14524A]'
                              : 'bg-[#E3F3E6] border-[#9CD0A7] text-[#2D6E3B]'
                          }`}
                        >
                          {owned
                            ? isKingdom
                              ? 'مُطبّقة كاملة'
                              : 'في ممتلكاتك'
                            : TESTING_FREE
                              ? getPackagePriceLabelAr(pkg)
                              : pricingConfig?.skinPricesDiamonds[pkg.id] !== undefined
                                ? `${diamondsCountAr(resolveSkinPriceDiamonds(pricingConfig, pkg.id))} — سعر الإدارة`
                                : getPackagePriceLabelAr(pkg)}
                        </span>
                      </span>
                      <span className="block text-xs text-[#4F3F2B] leading-relaxed whitespace-pre-line break-words">
                        {pkg.taglineAr}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Package actions */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {!selectedOwned ? (
                  <button
                    type="button"
                    disabled={!onClaimPackage}
                    onClick={() => onClaimPackage?.(selectedPackageId)}
                    className="min-h-11 max-w-full whitespace-normal break-words leading-snug px-4 rounded-xl bg-[#C9962E] hover:bg-[#B5851F] text-white text-xs font-extrabold transition-colors"
                  >
                    أخذ الحزمة — {getPackagePriceLabelAr(selectedPkg)}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={selectedFullyApplied || !onApplyPackage}
                    onClick={() => onApplyPackage?.(selectedPackageId)}
                    className={`min-h-11 max-w-full whitespace-normal break-words leading-snug px-4 rounded-xl text-xs font-extrabold transition-colors ${
                      selectedFullyApplied
                        ? 'bg-[#EFE2C2] text-[#8A5F12] cursor-default'
                        : 'bg-[#14524A] hover:bg-[#1B685E] text-white'
                    }`}
                  >
                    {selectedFullyApplied
                      ? 'مُطبّقة كاملة الآن'
                      : selectedIsKingdom
                        ? 'إعادة تطبيق الحزمة كاملة'
                        : 'تفعيل الحزمة كاملة'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={!onSetPreview}
                  onClick={() =>
                    selectedPreviewed
                      ? endPreview()
                      : onSetPreview?.(
                          buildPackagePreviewSelection(
                            selection,
                            selectedPackageId
                          )
                        )
                  }
                  className="min-h-11 max-w-full whitespace-normal break-words leading-snug px-4 rounded-xl bg-[#EFE2C2] hover:bg-[#E5D3A8] border border-[#DFC996] text-[#7D530D] text-xs font-extrabold transition-colors"
                >
                  {selectedPreviewed
                    ? 'إنهاء المعاينة'
                    : 'معاينة الحزمة كاملة'}
                </button>
              </div>

              {selectedPackageId === 'pharaonic' && (
                <p className="text-xs font-bold text-[#6F5C43] leading-relaxed px-1">
                  <span className="block">الحزمة دي بتغيّر خمسة مباني بس.</span>
                  <span className="block">باقي المباني على تصميمها الأساسي.</span>
                  <span className="block">المطالبة مجانية دلوقتي، بلا خصم ماس.</span>
                </p>
              )}

              {/* The package's designs as cards, not rows */}
              <div className="grid grid-cols-2 gap-1.5 min-w-0">
                {PACKAGE_COVERED_THEMES.filter(
                  (themeId) => selectedPkg.variants[themeId]
                ).map((themeId) => (
                  <DesignCard
                    key={themeId}
                    state={state}
                    packageId={selectedPackageId}
                    themeId={themeId}
                    previewSelection={previewSelection}
                    onSetPreview={onSetPreview}
                    onSetBuildingVariant={onSetBuildingVariant}
                  />
                ))}
                {/* The ground skin belongs to the package as a whole */}
                <div className="min-w-0 p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <span className="min-w-0 text-xs font-extrabold text-[#2B2118] leading-snug break-words">
                      أرضية المملكة — {selectedPkg.nameAr}
                    </span>
                    <span
                      className={`min-w-0 max-w-full break-words px-1.5 py-0.5 rounded-md border text-xs font-extrabold ${TIER_CHIP_CLASSES.original}`}
                    >
                      أرضية الحزمة
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#4F3F2B]">
                    {GROUND_SKIN_NAMES_AR[selectedPkg.groundSkinId]}
                    {resolveGroundSkinId(selection) ===
                      selectedPkg.groundSkinId &&
                      selection.packageId === selectedPackageId &&
                      ' — تظهر الآن في مملكتك'}
                  </div>
                  <button
                    type="button"
                    disabled={!onSetPreview}
                    onClick={() =>
                      selectedPreviewed
                        ? endPreview()
                        : onSetPreview?.(
                            buildPackagePreviewSelection(
                              selection,
                              selectedPackageId
                            )
                          )
                    }
                    className="min-h-11 max-w-full whitespace-normal break-words leading-snug px-3 py-1 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-xs font-extrabold transition-colors"
                  >
                    {selectedPreviewed ? 'إنهاء المعاينة' : 'معاينة في المملكة'}
                  </button>
                </div>
              </div>

              {selectedPackageId === 'pharaonic' && (
                <p className="text-xs font-bold text-[#6F5C43] leading-relaxed px-1">
                  <span className="block">ملابس الشعب الفرعونية</span>
                  <span className="block">لا تظهر إلا عند تطبيق الحزمة كاملة.</span>
                  <span className="block">الحزمة خمسة مباني وأرضية بس.</span>
                </p>
              )}
              {selectedOwned && !selectedFullyApplied && (
                <p className="text-xs font-bold text-[#6F5C43]">
                  التفعيل والتبديل بين ممتلكاتك متاح أيضًا من «ممتلكاتي»
                  بدواوين القصر.
                </p>
              )}
            </>
          )}

          {axis === 'building' && (
            <>
              {/* Building rail — pick a building, see all its designs */}
              <div className="flex items-center gap-1 flex-wrap">
                {buildingsWithDesigns.map((themeId) => (
                  <button
                    key={themeId}
                    type="button"
                    onClick={() => setSelectedThemeId(themeId)}
                    aria-pressed={selectedThemeId === themeId}
                    className={`max-w-full whitespace-normal break-words leading-snug px-2 min-h-11 rounded-xl text-xs font-extrabold transition-colors ${
                      selectedThemeId === themeId
                        ? 'bg-[#14524A] text-white shadow-sm border border-[#14524A]'
                        : 'bg-[#EFE2C2] text-[#4F3F2B] hover:bg-[#E5D3A8] border border-[#DFC996]'
                    }`}
                  >
                    {selectedThemeId === themeId ? '✓ ' : ''}{STRINGS.themes[themeId].name}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5 min-w-0">
                {PACKAGE_IDS.filter(
                  (pid) => THEME_PACKAGES[pid].variants[selectedThemeId]
                ).map((pid) => (
                  <DesignCard
                    key={pid}
                    state={state}
                    packageId={pid}
                    themeId={selectedThemeId}
                    previewSelection={previewSelection}
                    onSetPreview={onSetPreview}
                    onSetBuildingVariant={onSetBuildingVariant}
                  />
                ))}
              </div>
              <p className="text-xs font-bold text-[#6F5C43] leading-relaxed px-1">
                <span className="block">كل تصميم موجود لهذا المبنى يظهر هنا.</span>
                <span className="block">وما لا يظهر غير موجود بعد.</span>
                <span className="block">لا شيء مخفي عنك.</span>
              </p>
            </>
          )}

          {/* Truthful kingdom status (persisted selection, never the preview) */}
          <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1">
            <div className="text-xs font-bold text-[#4F3F2B]">
              أرضية المملكة المحفوظة:{' '}
              {GROUND_SKIN_NAMES_AR[resolveGroundSkinId(selection)]} —{' '}
              {THEME_PACKAGES[selection.packageId].nameAr}
            </div>
            <div className="text-xs font-bold text-[#4F3F2B]">
              <span className="block">ملابس الشعب الحالية:</span>
              {resolveOutfitPaletteId(selection) === 'pharaonic_linen' ? (
                <span className="block">فرعونية — كتان أبيض وياقة ذهبية (الحزمة كاملة)</span>
              ) : selection.packageId === 'pharaonic' &&
                  !isCompletePackageApplied(selection, 'pharaonic') ? (
                <>
                  <span className="block">أساسية — الملابس الفرعونية</span>
                  <span className="block">تحتاج تطبيق الحزمة كاملة</span>
                </>
              ) : (
                <span className="block">أساسية</span>
              )}
              <span className="block">الحزمة خمسة مباني وأرضية بس.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
