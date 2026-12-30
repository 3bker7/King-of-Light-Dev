import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Coins,
  Crown,
  Hammer,
  Heart,
  Lock,
  Mountain,
  Pickaxe,
  Search,
  Store,
  Wheat,
  X,
} from 'lucide-react';
import { CATEGORY_ORDER, CATEGORY_THEMES, THEMES } from '../game/constants';
import { derivedBuildCost } from '../game/pricing';
import { checkMaterialCosts } from '../game/production';
import { STRINGS } from '../game/strings';
import type {
  Citizen,
  Cube,
  PriceMap,
  ThemeCategory,
  ThemeId,
  MaterialRequest,
  PalaceOfficeTab,
  TradedResourceKey,
  Warehouse,
} from '../game/types';
import { MaterialRequirementsCard } from './MaterialRequirementsCard';
import { resolveLevelGate } from '../game/developerMode';
import { ThemeIcon } from './ResourceIcon';
import { BRIDGE_DEFS, type Bridge, type BridgeKind } from '../game/bridges';
import { buildMenuLockReasonView } from '../game/buildMenu';
import { formatCoinsAr } from '../game/kingsCoin';
import { searchEverything, searchResultKey, type SearchMenuId } from '../game/globalSearch';
import { installBuildCardOverlapDiagnostic } from './buildCardOverlap';

interface BuildDockProps {
  gold: number;
  level: 1 | 2;
  warehouse: Warehouse;
  prices: PriceMap;
  cubes: Cube[];
  activeBuildTheme: ThemeId | null;
  inspectedShortTheme: ThemeId | null;
  openCategory: ThemeCategory | null;
  pulsingTheme: ThemeId | null;
  pulsingBridgeKind?: BridgeKind | null;
  kingdomOpen: boolean;
  pendingLandRequests?: number;
  onToggleCategory: (cat: ThemeCategory | null) => void;
  onSelectTheme: (themeId: ThemeId | null, closePanel?: boolean) => void;
  onInspectShortTheme: (themeId: ThemeId | null) => void;
  // Building info cards (owner 2026-12-05): the «؟» button opens a
  // read-only card BEFORE purchase. It never selects a theme.
  onOpenInfo: (themeId: ThemeId) => void;
  onBuyMaterials: (items: Partial<Record<TradedResourceKey, number>>) => void;
  onBuildProducer: (resource: TradedResourceKey) => void;
  materialRequests?: MaterialRequest[];
  alliedCount?: number;
  onPublishMaterialRequest?: (channel: 'market' | 'alliance', resource: TradedResourceKey, quantity: number) => void;
  onCancelMaterialRequest?: (requestId: string) => void;
  onOpenAlliance?: () => void;
  onToggleKingdom: () => void;
  // Chain Step 3, element 9: the herd choice for a pasture being
  // placed (element 6 built the engine mechanism; this is its picker).
  pastureAnimal?: 'sheep' | 'cattle';
  onSetPastureAnimal?: (animal: 'sheep' | 'cattle') => void;
  // S1 — King's Currency: the king's coin balance (hundredths) and
  // the pay-with-coins choice for the next placement. The toggle
  // renders only when the currency is unlocked with a balance.
  kingsCoinCents?: number;
  payWithCoins?: boolean;
  onSetPayWithCoins?: (v: boolean) => void;
  /** Developer mode (owner ruling 2026-12-05 22:01): every building
      unlock level reads as satisfied for the developer's account. */
  isDeveloper?: boolean;
  /** V3.53: bridge placement mode (wooden 1 cell / stone 2). */
  activeBridgeKind?: BridgeKind | null;
  onSelectBridge?: (kind: BridgeKind | null) => void;
  onSearchMenu?: (menuId: SearchMenuId) => void;
  onSearchOffice?: (tab: PalaceOfficeTab) => void;
  citizens?: readonly Citizen[];
  bridges?: ReadonlyArray<Bridge>;
  /** Current goal cards for search (V3.2785). */
  searchGoals?: ReadonlyArray<{ id: string; labelAr: string;
    period: 'daily' | 'weekly' | 'monthly' | 'challenge' }>;
  onSearchCitizen?: (citizenId: number) => void;
  onSearchLand?: (cubeId: number, themeId?: ThemeId) => void;
  onSearchOpenChange?: (open: boolean) => void;
  /** V3.446: App owns search-open (single source). Signal props
   *  let App/BuildDock desync: return/Escape acted on a state the
   *  panel did not show. */
  searchOpen?: boolean;
  /** V3.449: App owns the query too — return restores it even if
   *  the dock remounts or swaps rail variant. */
  searchQuery?: string;
  onSearchQueryChange?: (query: string) => void;
  /** V3.2368: real typing in the field only — App latches
   *  tutorial search-used from this, never from query state
   *  (return-to-place fills that programmatically). */
  onSearchTyped?: (value: string) => void;
  /** V3.443 Instinct: crown dead across V3.437-V3.442 while the
   *  palace building press worked. Desktop rail and mobile bar both
   *  rendered (one CSS-hidden) with identical aria-labels, so a
   *  label-targeted press could land on the hidden twin. Render
   *  only the variant for the current layout. */
  isNarrow?: boolean;
}

function CategoryIcon({
  category,
  className = 'w-5 h-5',
}: {
  category: ThemeCategory;
  className?: string;
}) {
  switch (category) {
    case 'food':
      return <Wheat className={className} />;
    case 'mines':
      return <Pickaxe className={className} />;
    case 'industry':
      return <Hammer className={className} />;
    case 'trade':
      return <Store className={className} />;
    case 'welfare':
      return <Heart className={className} />;
  }
}

export function BuildDock({
  gold,
  level,
  warehouse,
  prices,
  cubes,
  activeBuildTheme,
  inspectedShortTheme,
  openCategory,
  pulsingTheme,
  pulsingBridgeKind = null,
  kingdomOpen,
  pendingLandRequests = 0,
  onToggleCategory,
  onSelectTheme,
  onInspectShortTheme,
  onBuyMaterials,
  onBuildProducer,
  materialRequests,
  alliedCount,
  onPublishMaterialRequest,
  onCancelMaterialRequest,
  onOpenAlliance,
  onToggleKingdom,
  pastureAnimal = 'sheep',
  onSetPastureAnimal,
  kingsCoinCents = 0,
  payWithCoins = false,
  onSetPayWithCoins,
  isDeveloper = false,
  onOpenInfo,
  activeBridgeKind = null,
  onSelectBridge,
  onSearchMenu,
  onSearchOffice,
  citizens,
  bridges,
  searchGoals,
  onSearchCitizen,
  onSearchLand,
  onSearchOpenChange,
  searchOpen: searchOpenProp,
  searchQuery: searchQueryProp,
  onSearchQueryChange,
  onSearchTyped,
  isNarrow = false,
}: BuildDockProps) {
  // V3.450 Instinct V3.449: internal search state was a second
  // owner beside App — panel could show open while App read it
  // closed (return button visible over an empty field, tool still
  // armed). App is the only owner; no internal fallback state.
  const searchOpen = searchOpenProp ?? false;
  const setSearchOpen = (v: boolean | ((prev: boolean) => boolean)) => {
    const next = typeof v === 'function' ? v(searchOpen) : v;
    onSearchOpenChange?.(next);
  };
  // V3.446 Instinct: crown press produced no visible result in
  // three layouts and aria-expanded was null. Activate on
  // pointer-down (a layout shift between down/up can swallow the
  // click), dedupe the following click, keep keyboard click, and
  // expose expanded/controls so the press is provable.
  const crownPointerAtRef = useRef(0);
  // V3.2411: direct category switch keeps the sheet/panel scroll
  // container mounted, so it inherited the previous category's
  // scrollTop and the new category opened mid-list. Reset to top
  // on category change, before paint (V3.2410 pattern).
  const buildScrollRef = useRef<HTMLDivElement>(null);
  const [buildDetailsOpen, setBuildDetailsOpen] = useState(false);
  useLayoutEffect(() => {
    if (buildScrollRef.current) {
      buildScrollRef.current.scrollTop = 0;
    }
  }, [openCategory]);
  // V3.2616: diagnostic only — exposes the build-card
  // overlap measurement for live sessions; no visual or
  // behaviour change, CSS stays on HOLD until a real
  // intersection is measured.
  useEffect(() => { installBuildCardOverlapDiagnostic(); }, []);
  const handleCrownPointerDown = () => {
    crownPointerAtRef.current = Date.now();
    onToggleKingdom();
  };
  const handleCrownClick = () => {
    if (Date.now() - crownPointerAtRef.current < 700) return;
    onToggleKingdom();
  };
  const searchQuery = searchQueryProp ?? '';
  const setSearchQuery = (q: string) => {
    onSearchQueryChange?.(q);
  };
  // V3.443/V3.446: closing (Escape or picking a result) keeps the
  // query so «ارجع: البحث» restores field + results; only X clears.
  const searchResults = searchEverything(searchQuery, 40, { citizens, cubes, bridges, goals: searchGoals });
  // V3.2428: editing the query swaps the result list inside the
  // same mounted scroll body, so it inherited the previous
  // query's scrollTop and the new best results opened above the
  // window. Reset to top on query change, before paint
  // (V3.2410 pattern).
  const searchResultsRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (searchResultsRef.current) {
      searchResultsRef.current.scrollTop = 0;
    }
  }, [searchQuery]);
  // V3.252 build menu without confusion: locked buildings are NOT
  // filtered away. Every building in the category renders — unlocked
  // first, then locked dimmed with a lock, its name and the unlock
  // level — so the player can see what is coming and why it cannot
  // be built yet. Developer mode: every unlock level reads as
  // satisfied (identity already resolved to a boolean by App).
  const isThemeLocked = (id: ThemeId): boolean =>
    !resolveLevelGate(THEMES[id].unlockLevel, level, isDeveloper).open;
  const categoryAllLocked = (cat: ThemeCategory): boolean =>
    CATEGORY_THEMES[cat].every((id) => isThemeLocked(id));

  const handlePickTheme = (id: ThemeId, isShortMaterials: boolean) => {
    if (isShortMaterials) {
      onInspectShortTheme(inspectedShortTheme === id ? null : id);
      return;
    }
    onInspectShortTheme(null);
    // V3.2478 (Instinct live 13:56): placement stays
    // armed after choosing/placing, so re-pressing
    // the same card toggled it OFF — no fly, marks
    // vanished, tutorial press-and-go broke. A card
    // press always arms + flies to the mark; cancel
    // lives on the banner «إلغاء» button.
    // Element 1.2: choosing a theme collapses the panel back to the rail
    onSelectTheme(id, true);
  };

  const openThemes = openCategory
    ? [...CATEGORY_THEMES[openCategory]].sort(
        (a, b) => Number(isThemeLocked(a)) - Number(isThemeLocked(b))
      )
    : [];


  // V3.53 (owner: «اعمل خيار بناء كوبري... في كوبرين تختار منهم
  // واحد»): two bridge kinds, any terrain, merging with neighbours (V3.394).
  const renderBridgeCards = () => (
    <div className="space-y-1.5 mt-2">
      <div className="text-xs font-extrabold text-[#6F5528] px-1">
        كباري في أي مكان
      </div>
      {(Object.values(BRIDGE_DEFS)).map((def) => {
        const affordable = gold >= def.cost;
        const selected = activeBridgeKind === def.kind;
        const isPulsing = pulsingBridgeKind === def.kind;
        return (
          <button
            key={def.kind}
            type="button"
            data-build-card={`bridge:${def.kind}`}
            data-build-card-touch="bridge"
            disabled={!affordable}
            aria-pressed={selected}
            onClick={() => onSelectBridge?.(selected ? null : def.kind)}
            className={`min-h-11 w-full text-right rounded-xl border p-2.5 transition-all ${
              isPulsing
                ? 'bg-[#FDF8EC] border-dashed border-[#C9962E] ring-2 ring-[#C9962E]/50 animate-pulse'
                : selected
                ? 'bg-[#F3E2BD] border-[#C9962E] ring-2 ring-[#C9962E]/60'
                : affordable
                  ? 'bg-[#FDF8EC] border-[#E3D3AC] hover:border-[#C9962E]'
                  : 'bg-[#EFE6D2] border-[#DFD2B6] opacity-55 grayscale'
            }`}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#2B2118]">
                {def.kind === 'wooden' ? '🪵' : '🧱'} {def.nameAr}
              </span>
              <span className="text-xs font-extrabold text-[#8A5F12]">
                {def.cost} ذهب
              </span>
            </span>
            <span className="block text-xs text-[#6F5528] mt-1">
              {def.descAr}
            </span>
            {!affordable && (
              <span className="block text-xs font-extrabold text-[#A63A2E] mt-1">
                ذهب خزينتك مش مكفي — الكوبري محتاج {def.cost} ذهب من الخزينة بس
              </span>
            )}
          </button>
        );
      })}
      {activeBridgeKind && (
        <div className="text-xs font-bold text-[#14524A] px-1">
          اختار أي مكان مضيء للكوبري
        </div>
      )}
    </div>
  );

  const renderThemeCards = () => (
    <div className="space-y-1.5">
      {/* V3.402 owner law: menu face is short — the explanation
          wall is folded behind «تفاصيل», closed by default, never
          deleted. Cards come first. */}
      {openCategory && (
        <div className="rounded-xl border border-[#C9962E]/60 bg-[#FBF3DF] px-2.5 py-1.5">
          <button type="button" aria-expanded={buildDetailsOpen} onClick={() => setBuildDetailsOpen((v) => !v)} className="flex min-h-11 w-full cursor-pointer items-center justify-between text-xs font-extrabold text-[#8A5F12]">
            <span>تفاصيل القائمة</span><span>{buildDetailsOpen ? 'إخفاء' : 'إظهار'}</span>
          </button>
          {buildDetailsOpen && (
          <div className="mt-1.5 space-y-1">
            {buildMenuLockReasonView({
              category: openCategory, level, isDeveloper, gold, warehouse, prices,
            }).linesAr.map((line) => (
              <div key={line} className="text-xs font-semibold text-[#6F5528]">
                {line}
              </div>
            ))}
          </div>
          )}
        </div>
      )}
      {openThemes.map((id) => {
        const def = THEMES[id];
        const isLocked = isThemeLocked(id);
        const matCheck = checkMaterialCosts(warehouse, id, level);
        // B22: the dock shows — and gates on — the price the king will
        // actually be charged (anchor moved by its material index).
        const buildCost = derivedBuildCost(id, prices);
        const hasGold = gold >= buildCost;
        const affordable = !isLocked && hasGold && matCheck.ok;
        const isShortMaterials = !isLocked && (level >= 2 || isDeveloper) && !matCheck.ok;
        const isSelected = activeBuildTheme === id;
        const isInspectedShort = inspectedShortTheme === id && isShortMaterials;
        const isPulsing = pulsingTheme === id;
        // V3.293: level 1 sees the explanatory material card too.
        const hasMaterialEntries =
          !isLocked &&
          Boolean(
            def.materialCosts &&
              Object.values(def.materialCosts).some((v) => (v ?? 0) > 0)
          );

        return (
          <div
            key={id}
            data-build-card={id}
            className={`w-full rounded-xl border transition-all duration-150 ${
              isPulsing
                ? 'bg-[#FDF8EC] border-dashed border-[#C9962E] ring-2 ring-[#C9962E]/50 animate-pulse'
                : isSelected || isInspectedShort
                  ? 'bg-[#F3E2BD] border-[#C9962E] ring-2 ring-[#C9962E]/60'
                  : isLocked
                    ? 'bg-[#EFE6D2] border-[#DFD2B6] opacity-70'
                    : affordable
                    ? 'bg-[#FDF8EC] border-[#E3D3AC] hover:border-[#C9962E] hover:bg-[#F7EBD0]'
                    : isShortMaterials
                      ? 'bg-[#F9F0DD] border-[#DEC699] hover:border-[#C9962E]'
                      : 'bg-[#EFE6D2] border-[#DFD2B6]'
            }`}
          >
            {/* V3.2501: tutorial target on the card ROW
                (select + «؟») — on the inner select
                button alone the pulse centred +25.5px
                right of the card; on the outer card it
                would swallow the materials strip below
                (team audit). Locked: aria-disabled. */}
            <div className="flex items-stretch"
              data-tutorial-target={`card:${id}`}
              aria-disabled={isLocked || undefined}>
              <button
                type="button"
                disabled={isLocked}
                aria-pressed={isSelected}
                data-build-card-touch="select"
                aria-label={`بطاقة بناء ${STRINGS.themes[id].name}`}
                onClick={() => handlePickTheme(id, isShortMaterials)}
                className={`min-h-11 flex-1 min-w-0 text-right p-2.5 space-y-1.5 ${
                  isLocked ? 'opacity-55 grayscale' : ''
                }`}
              >
                <div className="min-h-11 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#14524A]/10 text-[#14524A] flex items-center justify-center shrink-0">
                      <ThemeIcon themeId={id} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#2B2118] line-clamp-2 break-words">
                        {STRINGS.themes[id].name}
                      </div>
                      <div className="text-xs font-semibold text-[#6F5C43]">
                        {STRINGS.footprint[def.footprint]} ·{' '}
                        {STRINGS.buildDock.workersNeeded(def.workers)} · المستوى {def.unlockLevel} · المستوى {def.unlockLevel}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end shrink-0">
                    <div className="flex items-center gap-0.5 text-xs font-extrabold text-[#8A5F12]">
                      <Coins className="w-3.5 h-3.5 text-[#C9962E]" />
                      <span className="tabular-nums-latin">{buildCost} ذهب</span>
                    </div>
                    {/* V3.2818: moved price names its base (lamp
                        post has no materials; basket index moves
                        it off 15 with no reason shown). */}
                    {buildCost !== def.cost && (
                      <div className="text-xs font-bold text-[#6F5C43]">
                        أساسه {def.cost} ذهب
                      </div>
                    )}
                  </div>
                </div>

                {def.rockyOnly && (
                  <div className="flex items-center gap-1 text-xs font-bold text-[#6F5C43]">
                    <Mountain className="w-3 h-3 shrink-0" />
                    <span>{STRINGS.buildDock.rockyOnlyTag}</span>
                  </div>
                )}
                {/* V3.252: the reason this card cannot build, named
                    plainly and separately: level lock vs gold vs
                    materials — never one silent grey card. */}
                {isLocked ? (
                  <div className="flex items-center gap-1 text-xs font-extrabold text-[#8A5F12]">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>{STRINGS.buildDock.lockedAtLevel(def.unlockLevel)}</span>
                  </div>
                ) : !hasGold ? (
                  <div className="text-xs font-extrabold text-[#A63A2E]">
                    {STRINGS.buildDock.notEnoughGoldFor(buildCost)}
                  </div>
                ) : isShortMaterials ? (
                  <div className="text-xs font-extrabold text-[#A63A2E]">
                    {STRINGS.buildDock.materialsShort}
                  </div>
                ) : null}
              </button>

              {/* Info «؟» — beside the building, BEFORE purchase. A
                sibling of the (sometimes disabled) select button, so it
                always works — even when the king cannot afford the
                building yet. It only opens the card: no placement, no
                spending (see handlePickTheme vs onOpenInfo). */}
              <button
                type="button"
                onClick={() => onOpenInfo(id)}
                data-build-card-touch="info"
                aria-label={`معلومات عن ${STRINGS.themes[id].name}`}
                data-tutorial-target="panel:building-info"
                title={`معلومات عن ${STRINGS.themes[id].name}`}
                className="min-h-11 w-11 shrink-0 my-1.5 ml-1.5 rounded-xl border border-[#C9962E] bg-[#FBF3DF] text-[#8A5F12] text-lg font-extrabold flex items-center justify-center hover:bg-[#F4E7C8] active:bg-[#EEDFAF] transition-colors"
              >
                ؟
              </button>
            </div>

            {hasMaterialEntries && (
              <div className="px-2.5 pb-2.5 pt-1.5 border-t border-[#EFE3C5]">
                <MaterialRequirementsCard
                  themeId={id}
                  level={level}
                  isDeveloper={isDeveloper}
                  warehouse={warehouse}
                  gold={gold}
                  prices={prices}
                  cubes={cubes}
                  citizens={citizens}
                  showActions={isInspectedShort}
                  onBuyMaterials={onBuyMaterials}
                  onBuildProducer={onBuildProducer}
                  materialRequests={materialRequests}
                  alliedCount={alliedCount}
                  onPublishMaterialRequest={onPublishMaterialRequest}
                  onCancelMaterialRequest={onCancelMaterialRequest}
                  onOpenAlliance={onOpenAlliance}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      {searchOpen && (
        <div id="search-panel" data-search-panel="true" className="fixed inset-x-2 top-[calc(56px+env(safe-area-inset-top))] lg:inset-x-auto lg:right-[64px] lg:top-2 z-[70] w-auto lg:w-[320px] rounded-2xl border-2 border-[#C9962E] bg-[#FBF3DF] shadow-2xl p-2.5">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-[#14524A] shrink-0" />
            <input autoFocus value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); onSearchTyped?.(e.target.value); }}
              placeholder="ابحث: بيت، قمح، مواطن، أرض…" aria-label="حقل البحث" data-tutorial-target="panel:search-place:use"
              className="flex-1 min-h-11 min-w-0 rounded-lg border border-[#C9962E] bg-white px-2 py-2 text-sm font-bold text-[#2B2118]" />
            <button type="button" aria-label="إغلاق البحث" onClick={() => { setSearchOpen(false); setSearchQuery(''); }}
              className="w-11 h-11 shrink-0 rounded-lg bg-[#E7D5AE]/60 flex items-center justify-center"><X className="w-4 h-4" /></button>
          </div>
          <div ref={searchResultsRef} className="mt-2 max-h-[13dvh] overflow-y-auto space-y-1">
            {searchQuery.trim() && searchResults.length === 0 && (
              <div role="status" aria-live="polite" className="px-2 py-3 text-center text-xs font-bold text-[#6F5C43]">مفيش نتيجة لكده — جرّب كلمة تانية</div>
            )}
            {searchResults.map((r) => (
              <button key={searchResultKey(r)} type="button"
                onClick={() => {
                  // V3.443: keep the query — «ارجع: البحث» must restore
                  // the same field and results, not an empty panel.
                  setSearchOpen(false);
                  if (r.kind === 'building') {
                    const short = !isThemeLocked(r.themeId) && (level >= 2 || isDeveloper) && !checkMaterialCosts(warehouse, r.themeId, level).ok;
                    if (isThemeLocked(r.themeId) || short) { onToggleCategory(r.category); if (short) onInspectShortTheme(r.themeId); }
                    else handlePickTheme(r.themeId, false);
                  } else if (r.kind === 'resource') onBuildProducer(r.resource);
                  else if (r.kind === 'citizen') onSearchCitizen?.(r.citizenId);
                  else if (r.kind === 'land' || r.kind === 'existingBuilding' || r.kind === 'bridgeSegment') onSearchLand?.(r.cubeId, r.kind === 'existingBuilding' ? r.themeId : undefined);
                  else if (r.kind === 'bridge') onSelectBridge?.(r.bridgeKind);
                  else if (r.kind === 'office') onSearchOffice?.(r.officeTab);
                  else if (r.kind === 'goal') onSearchMenu?.(`goals-${r.period}`);
                  else onSearchMenu?.(r.menuId);
                }}
                className="min-h-11 w-full text-right rounded-xl border border-[#E3D3AC] bg-[#FDF8EC] hover:border-[#C9962E] px-3 py-2">
                <span className="block text-xs font-extrabold text-[#2B2118]">{r.labelAr}</span>
                <span className="block text-xs font-bold text-[#6F5C43]">{r.hintAr}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {/* Desktop Slim Icon Rail (56px wide, right edge in RTL) */}
      {!isNarrow && (
      <nav
        aria-label={STRINGS.buildDock.title}
        className="hidden lg:flex flex-col items-center justify-between w-[56px] shrink-0 py-2.5 bg-[#0E3A34] border-l border-[#1C5B52] relative z-[60]"
      >
        <div className="flex flex-col items-center gap-2">
          {/* Kingdom / Palace summary button */}
          <button
            type="button"
            onPointerDown={handleCrownPointerDown}
            onClick={handleCrownClick}
            aria-pressed={kingdomOpen}
            aria-expanded={kingdomOpen}
            aria-controls="palace-panel"
            data-crown-button="true"
            title={STRINGS.inspector.palaceTitle}
            aria-label={STRINGS.inspector.palaceTitle} data-tutorial-target="panel:palace"
            className={`min-h-11 relative w-11 h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors border ${
              kingdomOpen
                ? 'bg-[#C9962E] border-[#F2CA6B] text-[#2B2118] shadow-md'
                : 'bg-[#14524A] border-[#1F6A60] text-[#F2CA6B] hover:bg-[#1B685E]'
            }`}
          >
            <Crown className="w-4 h-4" /><span className="text-xs font-black leading-none">القصر</span>
            {pendingLandRequests > 0 && (
              <span className="absolute -top-1 -left-1 min-w-[16px] h-4 px-1 rounded-full bg-[#C9962E] text-[#2B2118] border border-[#FBF3DF] text-xs font-extrabold flex items-center justify-center tabular-nums-latin">
                {pendingLandRequests}
              </span>
            )}
          </button>

          <div className="w-7 h-px bg-[#1E5E55]" />

          <button type="button" onClick={() => setSearchOpen((v) => !v)} aria-expanded={searchOpen} aria-controls="search-panel" title="بحث في كل شيء" aria-label="بحث في كل شيء" data-tutorial-target="panel:search-place"
            className="min-h-11 w-11 h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 border bg-[#14524A] border-[#1F6A60] text-[#F2CA6B] hover:bg-[#1B685E]">
            <Search className="w-4 h-4" /><span className="text-xs font-black leading-none">بحث</span>
          </button>
          {/* 5 Build Category Icons */}
          {CATEGORY_ORDER.map((cat) => {
            const locked = categoryAllLocked(cat);
            const isOpen = openCategory === cat;

            return (
              <button
                key={cat}
                type="button"
                onClick={() => onToggleCategory(isOpen ? null : cat)}
                aria-expanded={isOpen}
                aria-controls="build-category-panel"
                data-tutorial-target={`panel:category:${cat}`}
                title={
                  locked
                    ? `${STRINGS.categories[cat]} (${STRINGS.buildDock.level2LockedCat})`
                    : STRINGS.categories[cat]
                }
                aria-label={
                  locked
                    ? `${STRINGS.categories[cat]} — ${STRINGS.buildDock.level2LockedCat}`
                    : STRINGS.categories[cat]
                }
                className={`min-h-11 relative w-11 h-[52px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors border ${
                  isOpen
                    ? 'bg-[#FBF3DF] border-[#C9962E] text-[#14524A] shadow-md'
                    : locked
                      ? 'bg-[#0B2E29] border-[#16463F] text-[#5F8A82] opacity-60'
                      : 'bg-[#14524A] border-[#1E6259] text-[#FBF3DF] hover:bg-[#1C6A60]'
                }`}
              >
                <CategoryIcon category={cat} className="w-4 h-4" /><span className="text-xs font-black leading-none">{STRINGS.categories[cat].split(' ')[0]}</span>
                {locked && (
                  <Lock className="w-2.5 h-2.5 absolute bottom-1 left-1 text-[#C9962E]" />
                )}
              </button>
            );
          })}
        </div>

        {activeBuildTheme === 'pasture' && (
          <div
            className="flex items-center gap-1 rounded-xl bg-[#FBF6E9] border border-[#C9962E] p-1 shadow-md"
            role="group"
            aria-label="نوع قطيع المرعى"
          >
            {(
              [
                { id: 'sheep', label: 'أغنام (لحم ضأن)' },
                { id: 'cattle', label: 'أبقار (لحم بقر)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={pastureAnimal === opt.id}
                onClick={() => onSetPastureAnimal?.(opt.id)}
                className={`min-h-11 px-2 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  pastureAnimal === opt.id
                    ? 'bg-[#14524A] text-white'
                    : 'text-[#2B2118] hover:bg-[#F4E7C8]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {activeBuildTheme && kingsCoinCents > 0 && (
          <button
            type="button"
            aria-pressed={payWithCoins}
            onClick={() => onSetPayWithCoins?.(!payWithCoins)}
            title="عملات الملك: حتى نصف الكلفة، تتحرق والذهب من الاحتياطي."
            className={`min-h-11 px-2.5 py-2 rounded-xl border text-xs font-extrabold shadow-md transition-colors ${
              payWithCoins
                ? 'bg-[#8A5F12] border-[#A9761B] text-white'
                : 'bg-[#FBF6E9] border-[#C9962E] text-[#6F5528] hover:bg-[#F4E7C8]'
            }`}
          >
            بعملات الملك ({formatCoinsAr(kingsCoinCents)})
          </button>
        )}

      </nav>
      )}

      {/* Desktop Slide-Out Category Overlay Panel (260px, overlays map right edge, does NOT shrink canvas) */}
      {!isNarrow && openCategory && openThemes.length > 0 && (
        <aside
          aria-label={STRINGS.categories[openCategory]}
          id="build-category-panel"
          data-ui="build-panel" className="panel-rise game-panel hidden lg:flex flex-col absolute top-2 bottom-3 right-[64px] w-[280px] z-30 overflow-hidden"
        >
          <div className="flex items-center justify-between px-3 py-2.5 bg-[#F4E7C8] border-b border-[#E3D3AC] panel-pinned-header">
            <div className="flex items-center gap-2 text-[#2B2118] min-w-0">
              <CategoryIcon
                category={openCategory}
                className="w-4 h-4 text-[#14524A] shrink-0"
              />
              <h2 className="text-xs font-extrabold line-clamp-2 break-words">
                {STRINGS.categories[openCategory]}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onToggleCategory(null)}
              aria-label={STRINGS.modals.close}
              className="min-h-11 w-11 h-11 rounded-lg hover:bg-[#E7D5AE] text-[#4F3F2B] flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div ref={buildScrollRef} className="flex-1 overflow-y-auto parchment-scroll p-2.5">
            {renderThemeCards()}
            {renderBridgeCards()}
          </div>
        </aside>
      )}

      {/* Mobile Bottom Sheet (owner 12:16 deeper: menus smaller, max 34% height, scene stays hero) */}
      {isNarrow && openCategory && openThemes.length > 0 && (
        <div id="build-category-panel" data-ui="build-sheet" role="region" aria-label={STRINGS.categories[openCategory]} className="lg:hidden fixed inset-x-0 bottom-[33px] z-30 px-2 pb-1.5 pointer-events-none">
          <div className="panel-rise pointer-events-auto w-full max-h-[13dvh] bg-[#FBF3DF] border-2 border-[#C9962E] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 bg-[#F4E7C8] border-b border-[#E3D3AC] panel-pinned-header">
              <div className="flex items-center gap-1.5 text-[#2B2118]">
                <CategoryIcon
                  category={openCategory}
                  className="w-4 h-4 text-[#14524A]"
                />
                <span className="text-xs font-extrabold">
                  {STRINGS.categories[openCategory]}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onToggleCategory(null)}
                aria-label={STRINGS.modals.close}
                className="min-h-11 w-11 h-11 rounded-lg bg-[#E7D5AE]/60 text-[#2B2118] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div ref={buildScrollRef} className="flex-1 overflow-y-auto parchment-scroll p-2.5">
              {renderThemeCards()}
              {renderBridgeCards()}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Icon Bar (64px tall). V3.2401 Instinct
          live 360x740: «الاستثمار» label 49px clipped in the
          46px button (7x48+gaps+px = 372 > 360 shrank buttons;
          49 > 46 inner even unshrunk). Labels 11px (44.9 fits)
          and gap/px tighten below 390 so buttons keep 48. */}
      {isNarrow && (
      <nav
        aria-label={STRINGS.buildDock.title}
        data-ui="bottom-homes"
        className="lg:hidden h-[33px] w-full bg-[#0E3A34] border-t-2 border-[#C9962E]/60 px-1 min-[390px]:px-1.5 pb-[env(safe-area-inset-bottom)] flex items-center justify-around min-[560px]:justify-center gap-0.5 min-[390px]:gap-1 min-[560px]:gap-4 shrink-0 z-30"
      >
        <button
          type="button"
          onPointerDown={handleCrownPointerDown}
          onClick={handleCrownClick}
          aria-pressed={kingdomOpen}
          aria-expanded={kingdomOpen}
          aria-controls="palace-panel"
          data-crown-button="true"
          title={STRINGS.inspector.palaceTitle}
          aria-label={STRINGS.inspector.palaceTitle} data-tutorial-target="panel:palace"
          className={`min-h-11 relative w-12 h-[46px] rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors border ${
            kingdomOpen
              ? 'bg-[#C9962E] border-[#F2CA6B] text-[#2B2118]'
              : 'bg-[#14524A] border-[#1F6A60] text-[#F2CA6B]'
          }`}
        >
          <Crown className="w-5 h-5" /><span className="text-xs font-black leading-none">القصر</span>
          {pendingLandRequests > 0 && (
            <span className="absolute -top-1 -left-1 min-w-[16px] h-4 px-1 rounded-full bg-[#C9962E] text-[#2B2118] border border-[#FBF3DF] text-xs font-extrabold flex items-center justify-center tabular-nums-latin">
              {pendingLandRequests}
            </span>
          )}
        </button>

        <button type="button" onClick={() => setSearchOpen((v) => !v)} aria-expanded={searchOpen} aria-controls="search-panel" title="بحث في كل شيء" aria-label="بحث في كل شيء" data-tutorial-target="panel:search-place"
          className="min-h-11 w-12 h-[46px] rounded-2xl flex flex-col items-center justify-center gap-0.5 border bg-[#14524A] border-[#1F6A60] text-[#F2CA6B]">
          <Search className="w-5 h-5" /><span className="text-xs font-black leading-none">بحث</span>
        </button>
        {CATEGORY_ORDER.map((cat) => {
          const locked = categoryAllLocked(cat);
          const isOpen = openCategory === cat;

          return (
            <button
              key={cat}
              type="button"
              onClick={() => onToggleCategory(isOpen ? null : cat)}
              aria-expanded={isOpen}
              aria-controls="build-category-panel"
              data-tutorial-target={`panel:category:${cat}`}
              title={
                locked
                  ? `${STRINGS.categories[cat]} (${STRINGS.buildDock.level2LockedCat})`
                  : STRINGS.categories[cat]
              }
              aria-label={
                locked
                  ? `${STRINGS.categories[cat]} — ${STRINGS.buildDock.level2LockedCat}`
                  : STRINGS.categories[cat]
              }
              className={`min-h-11 relative w-12 h-[46px] rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-colors border ${
                isOpen
                  ? 'bg-[#FBF3DF] border-[#C9962E] text-[#14524A]'
                  : locked
                    ? 'bg-[#0B2E29] border-[#16463F] text-[#5F8A82] opacity-60'
                    : 'bg-[#14524A] border-[#1E6259] text-[#FBF3DF]'
              }`}
            >
              <CategoryIcon category={cat} className="w-5 h-5" /><span className="text-xs font-black leading-none">{STRINGS.categories[cat].split(' ')[0]}</span>
              {locked && (
                <Lock className="w-2.5 h-2.5 absolute bottom-1 left-1 text-[#C9962E]" />
              )}
            </button>
          );
        })}
      </nav>
      )}
    </>
  );
}
