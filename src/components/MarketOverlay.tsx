import {
  Coins,
  Handshake,
  Package,
  RefreshCw,
  ShoppingBag,
  Star,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TRADED_RESOURCES } from '../game/constants';
import { offersCountAr, realDaysCountAr, unitsCountAr, unitsObjectCountAr } from '../game/countNounAr';
import { formatSilverAr, purseValueSilver } from '../game/silver';
import { STRINGS } from '../game/strings';
import type { GameState, TradedResourceKey } from '../game/types';
import { getWorldEpochDay } from '../net/worldBourse';
import {
  MARKET_DEPOSIT_MIN_GROSS,
  MARKET_DEPOSIT_STOCK_PER_DAY,
} from '../net/marketDepositCap';
import {
  computeSaleSplit,
  getDefaultListingForm,
  getListingPriceBoundsSilver,
  MARKET_RESERVATION_EXPLANATION_AR,
  marketListingBuyLimitLineAr,
  parseListingQtyInput,
  validateListingForm,
} from '../net/worldMarket';
import {
  MAX_LISTINGS_PER_KINGDOM,
  type MarketListing,
  type WorldKingdom,
} from '../net/worldTypes';
import { ResourceIcon } from './ResourceIcon';

export type MarketOverlayTab = 'market' | 'my_listings' | 'claims';

interface MarketOverlayProps {
  state: GameState;
  isOnline: boolean;
  myUid: string | null;
  listings: MarketListing[];
  myListings: MarketListing[];
  pendingClaimSilver: number;
  alliedUids: ReadonlySet<string>;
  kingdomsByUid: ReadonlyMap<string, WorldKingdom>;
  filterSellerUid: string | null;
  busy: boolean;
  /** Developer account (identity, both modes): trading is blocked
   *  for administration only. Shown BEFORE any form is filled —
   *  never as a surprise rejection after publishing. */
  developerMarketBlocked?: boolean;
  errorMessage: string | null;
  onClearSellerFilter: () => void;
  onRefresh: () => void;
  onListResource: (
    resource: TradedResourceKey,
    qty: number,
    unitPrice: number,
    embassyOnly: boolean
  ) => void;
  onCancelListing: (listingId: string) => void;
  onBuyListing: (listingId: string, qty: number) => void;
  /** V3.2089: real offer selection (tutorial practice);
   *  selecting shows details, spends no trade. */
  onSelectListing?: (listingId: string) => void;
  onCollectClaims: () => void;
  onClose: () => void;
  /** V3.886: search press asks for a market tab by its face
   *  name («عروضي»/«مستحقاتي»); nonce makes a repeat press on
   *  the same tab land again. */
  openTabRequest?: { tab: MarketOverlayTab; nonce: number } | null;
}

export function MarketOverlay({
  state,
  isOnline,
  myUid,
  listings,
  myListings,
  pendingClaimSilver,
  alliedUids,
  kingdomsByUid,
  filterSellerUid,
  busy,
  developerMarketBlocked = false,
  errorMessage,
  onClearSellerFilter,
  onRefresh,
  onListResource,
  onCancelListing,
  onBuyListing,
  onSelectListing,
  onCollectClaims,
  onClose,
  openTabRequest,
}: MarketOverlayProps) {
  const [tab, setTab] = useState<MarketOverlayTab>('market');
  // V3.2089: chosen offer stays highlighted with its details.
  const [selectedListingId, setSelectedListingId] =
    useState<string | null>(null);
  // V3.886: a search result for a market tab opens the panel on
  // that tab, not wherever the player last left it.
  useEffect(() => {
    if (openTabRequest) setTab(openTabRequest.tab);
  }, [openTabRequest]);
  // V3.2415: one scroll body serves all three tabs and stays mounted
  // across a direct tab switch, so it inherited the previous tab's
  // scrollTop and the new tab opened mid-list with its head scrolled
  // away. Reset to the top before paint on every tab change — and on
  // a repeat search press (nonce) landing on the already-open tab,
  // where `tab` itself never changes.
  const marketScrollRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (marketScrollRef.current)
      marketScrollRef.current.scrollTop = 0;
  }, [tab, openTabRequest?.nonce]);
  const [resourceFilter, setResourceFilter] = useState<TradedResourceKey | 'all'>('all');
  const [formResource, setFormResource] = useState<TradedResourceKey>('wheat');
  // Open on submittable values derived from the real stock (never a
  // fixed 10 against a smaller warehouse).
  const [formQty, setFormQty] = useState<number>(
    () => getDefaultListingForm('wheat', state.warehouse.wheat ?? 0).qty
  );
  const [formPrice, setFormPrice] = useState<number>(
    () => getDefaultListingForm('wheat', state.warehouse.wheat ?? 0).unitPriceSilver
  );
  const [formEmbassyOnly, setFormEmbassyOnly] = useState<boolean>(false);
  // V3.365: the quantity field keeps the player's exact digits
  // while typing (no per-keystroke clamp transforming 300/241/250
  // into other numbers); over the ceiling a named max message
  // shows and publish stays blocked until fixed.
  const [formQtyText, setFormQtyText] = useState<string | null>(null);

  const worldDay = getWorldEpochDay();
  const stockForForm = state.warehouse[formResource] ?? 0;
  // V3.362: the field's real ceiling is the smaller of stock and
  // the 240/day deposit cap, declared in the label — typing past
  // it stops AT the named cap instead of silently landing
  // elsewhere (Instinct: 300 typed, 30 shown, no reason).
  const maxQtyForForm = Math.min(stockForForm, MARKET_DEPOSIT_STOCK_PER_DAY);
  const qtyInput = parseListingQtyInput(
    formQtyText ?? String(formQty), Math.max(0, maxQtyForForm));
  const priceBounds = getListingPriceBoundsSilver(formResource);
  // Treasury value in silver: the shared market settles in silver (v2).
  // V3.1547: keep the half silver — «خزينتك» names the exact purse.
  const treasurySilverValue = purseValueSilver({
    gold: state.gold, silver: state.treasurySilver ?? 0,
  });

  const filteredListings = useMemo(() => {
    return listings
      .filter((l) => {
        if (filterSellerUid && l.sellerUid !== filterSellerUid) return false;
        if (resourceFilter !== 'all' && l.resource !== resourceFilter) return false;
        return l.qty > 0;
      })
      .sort((a, b) =>
        a.unitPriceSilver !== b.unitPriceSilver
          ? a.unitPriceSilver - b.unitPriceSilver
          : a.id.localeCompare(b.id)
      );
  }, [listings, filterSellerUid, resourceFilter]);

  const filteredSellerName = filterSellerUid
    ? kingdomsByUid.get(filterSellerUid)?.nameAr ?? 'مملكة محددة'
    : null;

  const handleSelectFormResource = (r: TradedResourceKey) => {
    setFormResource(r);
    const defaults = getDefaultListingForm(r, state.warehouse[r] ?? 0);
    setFormPrice(defaults.unitPriceSilver);
    setFormQty(defaults.qty);
    setFormQtyText(null);
  };

  const listingReasons = validateListingForm({
    isOnline,
    busy,
    developerMarketBlocked,
    activeListings: myListings.length,
    resource: formResource,
    qty: qtyInput.qty,
    unitPriceSilver: formPrice,
    stock: stockForForm,
  });
  const canSubmitListing = listingReasons.length === 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/50"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="السوق العالمي"
        onClick={(e) => e.stopPropagation()}
        data-ui="market-panel"
        className="game-panel w-full max-w-[600px] max-h-[85dvh] max-lg:max-h-[calc(100dvh-152px)] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div data-ui="market-hero" className="game-hero m-2 mb-0 flex items-center justify-between px-4 py-3 shrink-0 panel-pinned-header">
          <div className="flex items-center gap-2.5 text-white">
            <div className="w-11 h-11 rounded-full bg-[#F2CA6B] text-[#14524A] flex items-center justify-center shadow shrink-0"><Store className="w-6 h-6" /></div>
            <div>
              <h2 className="text-base font-black">السوق العالمي</h2>
              <p className="text-xs font-bold text-[#F2CA6B] whitespace-pre-line">
                {STRINGS.worldMarketExplainer}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {isOnline && (
              <button
                type="button"
                disabled={busy}
                onClick={onRefresh}
                title="تحديث العروض"
                aria-label="تحديث العروض"
                className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors disabled:opacity-40"
              >
                <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={STRINGS.modals.close}
              className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 items-stretch gap-1 px-3 py-2 bg-[#F8EED8] border-b border-[#E3D3AC] shrink-0">
          <button
            type="button"
            onClick={() => setTab('market')}
            aria-pressed={tab === 'market'}
            className={`flex min-w-0 min-h-11 flex-col lg:flex-row items-center justify-center gap-0 lg:gap-1.5 px-1 lg:px-2 py-1 lg:py-0 rounded-full overflow-hidden text-xs font-extrabold transition-colors ${
              tab === 'market'
                ? 'bg-[#14524A] text-white border border-[#14524A]'
                : 'text-[#4F3F2B] hover:bg-[#EFE0BC] border border-[#DFC996]'
            }`}
          >
            <span className="inline-flex min-w-0 max-w-full items-center justify-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              {tab === 'market' ? '✓ ' : ''}
              <span>السوق</span>
            </span>
            <span className="min-w-0 max-w-full text-center text-[11px] leading-tight opacity-80 tabular-nums-latin lg:text-xs [overflow-wrap:anywhere]">
              ({offersCountAr(filteredListings.length)})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('my_listings')}
            aria-pressed={tab === 'my_listings'}
            className={`flex min-w-0 min-h-11 flex-col lg:flex-row items-center justify-center gap-0 lg:gap-1.5 px-1 lg:px-2 py-1 lg:py-0 rounded-full overflow-hidden text-xs font-extrabold transition-colors ${
              tab === 'my_listings'
                ? 'bg-[#14524A] text-white border border-[#14524A]'
                : 'text-[#4F3F2B] hover:bg-[#EFE0BC] border border-[#DFC996]'
            }`}
          >
            <span className="inline-flex min-w-0 max-w-full items-center justify-center gap-1.5">
              <Package className="w-3.5 h-3.5 shrink-0" />
              {tab === 'my_listings' ? '✓ ' : ''}
              <span>عروضي</span>
            </span>
            <span className="min-w-0 max-w-full text-center text-[11px] leading-tight opacity-80 tabular-nums-latin lg:text-xs [overflow-wrap:anywhere]">
              ({offersCountAr(myListings.length)}/{offersCountAr(MAX_LISTINGS_PER_KINGDOM)})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('claims')}
            aria-pressed={tab === 'claims'}
            className={`flex min-w-0 min-h-11 flex-col lg:flex-row items-center justify-center gap-0 lg:gap-1.5 px-1 lg:px-2 py-1 lg:py-0 rounded-full overflow-hidden text-xs font-extrabold transition-colors ${
              tab === 'claims'
                ? 'bg-[#14524A] text-white border border-[#14524A]'
                : 'text-[#4F3F2B] hover:bg-[#EFE0BC] border border-[#DFC996]'
            }`}
          >
            <span className="inline-flex min-w-0 max-w-full items-center justify-center gap-1.5">
              <Coins className="w-3.5 h-3.5 shrink-0" />
              {tab === 'claims' ? '✓ ' : ''}
              <span>مستحقاتي</span>
            </span>
            {pendingClaimSilver > 0 && (
              <span className="min-w-0 max-w-full px-1.5 py-0.2 rounded-md bg-[#C9962E] text-[#2B2118] text-center text-[11px] leading-tight font-black tabular-nums-latin lg:text-xs [overflow-wrap:anywhere]">
                {formatSilverAr(pendingClaimSilver)}
              </span>
            )}
          </button>
        </div>

        {/* Body */}
        <div ref={marketScrollRef} className="flex-1 overflow-y-auto parchment-scroll p-3.5 space-y-3 text-xs">
          {!isOnline && (
            <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] text-center space-y-1">
              <p className="font-extrabold text-[#2B2118]">
                مملكتك على جهازك بس
              </p>
              <p className="text-xs text-[#6F5C43]">
                سجّل الدخول عبر «العالم المشترك» لعرض بضائعك أو<br />
                الشراء من الممالك الأخرى.
              </p>
            </div>
          )}

          {developerMarketBlocked && (
            <div className="p-3 rounded-xl bg-[#F8E7C1] border border-[#E2BA64] text-center space-y-1">
              <p className="font-extrabold text-[#8A5F12]">
                حساب المطوّر — الإدارة فقط
              </p>
              <p className="text-xs text-[#6F5C43]">
                <span className="block">لا بيع ولا شراء ولا تحصيل</span>
                <span className="block">من حساب المطوّر في أي وضع</span>
                <span className="block">يمكنك المشاهدة فقط</span>
                <span className="block">حتى لا يحرّك السوق المشترك.</span>
              </p>
            </div>
          )}

          {errorMessage && (
            <div role="alert" className="p-2.5 rounded-xl bg-[#FBE2DF] border border-[#E5ABA3] text-[#8E2A1F] font-bold whitespace-pre-line">
              {errorMessage}
            </div>
          )}

          {/* TAB 1: السوق */}
          {tab === 'market' && (
            <div className="space-y-2.5">
              {/* Filters */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <select
                    aria-label="تصفية العروض حسب المورد"
                    value={resourceFilter}
                    onChange={(e) =>
                      setResourceFilter(e.target.value as TradedResourceKey | 'all')
                    }
                    className="min-h-11 px-2.5 py-1 rounded-lg bg-[#FDF8EC] border border-[#D8C496] text-[#2B2118] text-xs font-bold"
                  >
                    <option value="all">كل الموارد</option>
                    {TRADED_RESOURCES.map((r) => (
                      <option key={r} value={r}>
                        {STRINGS.resources[r]}
                      </option>
                    ))}
                  </select>
                  {filteredSellerName && (
                    <button
                      type="button"
                      onClick={onClearSellerFilter}
                      className="min-h-11 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E6F2EF] border border-[#8CC3B8] text-[#14524A] text-xs font-extrabold"
                    >
                      <span>البائع: {filteredSellerName}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <span className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
                  خزينتك: {formatSilverAr(treasurySilverValue)}
                </span>
              </div>

              {filteredListings.length === 0 ? (
                <div className="py-8 text-center text-[#6F5C43] font-bold">
                  لا عروض شغالة مناسبة دلوقتي في السوق العالمي.
                  {listings.every((l) => l.qty <= 0) && (
                    <div className="mt-3">
                      {/* V3.2101 no-offers state: opening the
                          real listing form is the one honest
                          safe act; publishes/spends nothing. */}
                      <button type="button"
                        aria-label="اضغط عرض: اعرض بضاعتك" data-tutorial-target="panel:market-players:use"
                        onClick={() => {
                          setTab('my_listings');
                          onSelectListing?.('empty-mine');
                        }}
                        className="min-h-11 px-4 py-2 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-xs font-extrabold">
                        اعرض بضاعتك للبيع
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredListings.map((listing) => {
                    const isMine = myUid !== null && listing.sellerUid === myUid;
                    const isAllied =
                      !isMine && alliedUids.has(listing.sellerUid);
                    const sellerRep =
                      kingdomsByUid.get(listing.sellerUid)?.reputation ??
                      listing.sellerReputation ??
                      50;
                    const oneSplit = computeSaleSplit(listing.unitPriceSilver, isAllied);
                    const tenQty = Math.min(10, listing.qty);
                    const tenSplit = computeSaleSplit(
                      listing.unitPriceSilver * tenQty,
                      isAllied
                    );
                    const maxAffordableQty =
                      oneSplit.buyerPays > 0
                        ? Math.min(
                            listing.qty,
                            Math.floor(treasurySilverValue / oneSplit.buyerPaysSilver)
                          )
                        : 0;
                    const lockedByEmbassy =
                      listing.embassyOnly && !isAllied && !isMine;

                    return (
                      <div
                        key={listing.id}
                        className={`p-2.5 rounded-xl bg-[#FDF8EC] border space-y-2 ${selectedListingId === listing.id ? 'border-[#14524A] ring-2 ring-[#14524A]/40' : 'border-[#E3D3AC]'}`}
                      >
                        <button
                          type="button"
                          aria-label={`اضغط عرض ${STRINGS.resources[listing.resource]} من ${listing.sellerNameAr}`} data-tutorial-target="panel:market-players:use"
                          aria-pressed={selectedListingId === listing.id}
                          onClick={() => {
                            setSelectedListingId(listing.id);
                            onSelectListing?.(listing.id);
                          }}
                          className="flex w-full min-h-11 items-center justify-between gap-2 text-start"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-[#14524A]/10 text-[#14524A] flex items-center justify-center shrink-0">
                              <ResourceIcon
                                resource={listing.resource}
                                className="w-4 h-4"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-extrabold text-[#2B2118]">
                                  {STRINGS.resources[listing.resource]}
                                </span>
                                <span className="text-xs font-bold text-[#14524A] tabular-nums-latin">
                                  {unitsCountAr(listing.qty)}
                                </span>
                                {isAllied && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#E3F3E6] border border-[#9CD0A7] text-[#2D6E3B] text-xs font-extrabold">
                                    <Handshake className="w-3 h-3" />
                                    <span>حليف -20%</span>
                                  </span>
                                )}
                                {listing.embassyOnly && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#F8E7C1] border border-[#E2BA64] text-[#8A5F12] text-xs font-extrabold">
                                    للحلفاء فقط
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-xs text-[#6F5C43]">
                                <span className="min-w-0 break-words font-bold leading-snug">
                                  {listing.sellerNameAr}
                                  {isMine ? ' (أنت)' : ''}
                                </span>
                                <span className="inline-flex items-center gap-0.5 tabular-nums-latin shrink-0">
                                  <Star className="w-3 h-3 text-[#C9962E] fill-[#C9962E]" />
                                  {Math.round(sellerRep)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="text-left shrink-0">
                            <div className="font-extrabold text-[#8A5F12] tabular-nums-latin">
                              {formatSilverAr(listing.unitPriceSilver)} / وحدة
                            </div>
                            {isAllied && (
                              <div className="text-xs font-bold text-[#2D6E3B] tabular-nums-latin">
                                بعد خصم الحليف: {formatSilverAr(oneSplit.buyerPaysSilver)}
                              </div>
                            )}
                          </div>
                        </button>

                        {selectedListingId === listing.id && (
                          <div className="rounded-lg bg-[#E6F2EF] border border-[#8CC3B8] px-2.5 py-2 text-xs font-bold text-[#14524A] tabular-nums-latin space-y-0.5">
                            <p>تفاصيل العرض: الكل {unitsCountAr(listing.qty)} بـ{formatSilverAr(listing.qty * listing.unitPriceSilver)}</p>
                            <p>ينتهي بعد {realDaysCountAr(Math.max(0, listing.expiresDay - worldDay))}</p>
                          </div>
                        )}

                        {isOnline && !isMine && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={
                                busy ||
                                developerMarketBlocked ||
                                lockedByEmbassy ||
                                treasurySilverValue < oneSplit.buyerPaysSilver
                              }
                              onClick={() => onBuyListing(listing.id, 1)}
                              className="flex-1 min-h-11 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-40 text-white text-xs font-extrabold tabular-nums-latin transition-colors"
                            >
                              شراء {unitsObjectCountAr(1)} ({formatSilverAr(oneSplit.buyerPaysSilver)})
                            </button>
                            {listing.qty >= 10 && (
                              <button
                                type="button"
                                disabled={
                                  busy ||
                                  developerMarketBlocked ||
                                  lockedByEmbassy ||
                                  treasurySilverValue < tenSplit.buyerPaysSilver
                                }
                                onClick={() => onBuyListing(listing.id, 10)}
                                className="flex-1 min-h-11 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-40 text-white text-xs font-extrabold tabular-nums-latin transition-colors"
                              >
                                شراء {unitsObjectCountAr(10)} ({formatSilverAr(tenSplit.buyerPaysSilver)})
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={
                                busy || developerMarketBlocked || lockedByEmbassy || maxAffordableQty <= 0
                              }
                              onClick={() =>
                                onBuyListing(listing.id, maxAffordableQty)
                              }
                              className="flex-1 min-h-11 rounded-xl bg-[#C9962E] hover:bg-[#D6A43E] disabled:opacity-40 text-[#2B2118] text-xs font-extrabold tabular-nums-latin transition-colors"
                            >
                              الكل ({unitsCountAr(maxAffordableQty)})
                            </button>
                          </div>
                        )}
                        {isOnline && !isMine && (() => {
                          const limitLine = marketListingBuyLimitLineAr(
                            treasurySilverValue,
                            oneSplit.buyerPaysSilver,
                            listing.qty >= 10
                              ? tenSplit.buyerPaysSilver
                              : null,
                            lockedByEmbassy
                          );
                          return limitLine ? (
                            <p className="text-xs font-bold text-[#8E2A1F] text-center tabular-nums-latin">
                              {limitLine}
                            </p>
                          ) : null;
                        })()}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: عروضي */}
          {tab === 'my_listings' && (
            <div className="space-y-3">
              {/* Create new listing form */}
              <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#2B2118]">
                    عرض بضاعة جديدة
                  </span>
                  <span className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
                    المتاح لديك: {unitsCountAr(stockForForm)} / المطلوب للعرض: {unitsCountAr(formQty)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-[#6F5C43] mb-1">
                      المورد
                    </label>
                    <select
                      aria-label="المورد المعروض للبيع"
                      value={formResource}
                      onChange={(e) =>
                        handleSelectFormResource(
                          e.target.value as TradedResourceKey
                        )
                      }
                      className="w-full min-h-11 px-3 rounded-xl bg-white border border-[#D8C496] text-[#2B2118] font-bold"
                    >
                      {TRADED_RESOURCES.map((r) => (
                        <option key={r} value={r}>
                          {STRINGS.resources[r]} ({unitsCountAr(state.warehouse[r] ?? 0)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label id="market-offer-qty-label" className="block text-xs font-bold text-[#6F5C43] mb-1">
                      <span className="block">الكمية (من {unitsObjectCountAr(MARKET_DEPOSIT_MIN_GROSS)} حتى {unitsObjectCountAr(maxQtyForForm)})</span>
                      <span className="block">مخزونك {unitsCountAr(stockForForm)}</span>
                      <span className="block">وحد إيداع البضاعة اليومي {unitsCountAr(MARKET_DEPOSIT_STOCK_PER_DAY)}</span>
                    </label>
                    <input
                      aria-label="الكمية المعروضة للبيع"
                      aria-describedby="market-offer-qty-label"
                      type="text"
                      inputMode="numeric"
                      value={formQtyText ?? String(formQty)}
                      onChange={(e) => {
                        const parsed = parseListingQtyInput(
                          e.target.value, Math.max(0, maxQtyForForm));
                        setFormQtyText(e.target.value.replace(/[^0-9]/g, '').slice(0, 6));
                        setFormQty(parsed.qty);
                      }}
                      onBlur={() => setFormQtyText(null)}
                      className="w-full min-h-11 px-3 rounded-xl bg-white border border-[#D8C496] text-[#2B2118] font-bold tabular-nums-latin"
                    />
                    {qtyInput.messageAr && (
                      <span role="alert" className="block text-xs font-bold text-[#C44536] mt-1">
                        {qtyInput.messageAr}
                      </span>
                    )}
                  </div>

                  <div>
                    <label id="market-offer-price-label" className="block text-xs font-bold text-[#6F5C43] mb-1">
                      سعر الوحدة بالفضة (من {formatSilverAr(priceBounds.min)} حتى {formatSilverAr(priceBounds.max)})
                    </label>
                    <input
                      aria-label="سعر الوحدة بالفضة"
                      aria-describedby="market-offer-price-label"
                      type="number"
                      min={priceBounds.min}
                      max={priceBounds.max}
                      value={formPrice}
                      onChange={(e) =>
                        setFormPrice(
                          Math.min(
                            priceBounds.max,
                            Math.max(
                              priceBounds.min,
                              Math.floor(Number(e.target.value) || priceBounds.min)
                            )
                          )
                        )
                      }
                      className="w-full min-h-11 px-3 rounded-xl bg-white border border-[#D8C496] text-[#2B2118] font-bold tabular-nums-latin"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-[#4F3F2B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formEmbassyOnly}
                      onChange={(e) => setFormEmbassyOnly(e.target.checked)}
                      className="h-5 w-5 rounded border-[#C9962E]"
                    />
                    <span>لحلفاء السفارات فقط</span>
                  </label>
                  <button
                    type="button"
                    disabled={!canSubmitListing}
                    onClick={() =>
                      onListResource(
                        formResource,
                        formQty,
                        formPrice,
                        formEmbassyOnly
                      )
                    }
                    className="min-h-11 px-5 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-40 text-white font-extrabold transition-colors"
                  >
                    نشر العرض (يُخصم من المخزن)
                  </button>
                </div>

                <p className="text-xs text-[#6F5C43] leading-relaxed whitespace-pre-line">
                  {MARKET_RESERVATION_EXPLANATION_AR}
                  {canSubmitListing &&
                    `\nستحجز الآن ${unitsCountAr(formQty)} ويتبقى في مخزنك ${unitsCountAr(stockForForm - formQty)}.`}
                </p>
                {listingReasons.length > 0 && (
                  <ul className="text-xs font-bold text-[#8E2A1F] space-y-0.5">
                    {listingReasons.map((reason) => (
                      <li key={reason} className="whitespace-pre-line">• {reason}</li>
                    ))}
                  </ul>
                )}
              </div>

              {/* My active listings */}
              {myListings.length === 0 ? (
                <div role="status" aria-live="polite" className="py-5 text-center text-[#6F5C43] font-bold">
                  ليس لديك عروض نشطة حالياً.
                </div>
              ) : (
                <div className="space-y-2">
                  {myListings.map((l) => {
                    const daysLeft = Math.max(0, l.expiresDay - worldDay);
                    return (
                      <div
                        key={l.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <ResourceIcon
                            resource={l.resource}
                            className="w-4 h-4 text-[#14524A] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-extrabold text-[#2B2118] tabular-nums-latin">
                              {STRINGS.resources[l.resource]} {unitsCountAr(l.qty)} ·{' '}
                              {formatSilverAr(l.unitPriceSilver)}
                            </div>
                            <div className="text-xs text-[#6F5C43] tabular-nums-latin">
                              متبقي {realDaysCountAr(daysLeft)}
                              {l.embassyOnly ? ' · للحلفاء فقط' : ''}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busy || developerMarketBlocked}
                          onClick={() => onCancelListing(l.id)}
                          className="min-h-11 inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#FBE2DF] hover:bg-[#F5CCC7] border border-[#E5ABA3] text-[#8E2A1F] text-xs font-extrabold transition-colors disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>إلغاء واسترجاع</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: مستحقاتي */}
          {tab === 'claims' && (
            <div className="p-4 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] text-center space-y-3">
              <div className="w-11 h-11 mx-auto rounded-xl bg-[#C9962E]/20 border border-[#C9962E]/50 text-[#8A5F12] flex items-center justify-center">
                <Coins className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#6F5C43]">
                  مستحقات مبيعات السوق العالمي الجاهزة للتحصيل
                </p>
                <p className="text-2xl font-black text-[#8A5F12] tabular-nums-latin mt-1">
                  {formatSilverAr(pendingClaimSilver)}
                </p>
              </div>
              <button
                type="button"
                disabled={!isOnline || busy || developerMarketBlocked || pendingClaimSilver <= 0}
                onClick={onCollectClaims}
                className="w-full min-h-11 py-2.5 px-4 rounded-xl bg-[#14524A] hover:bg-[#1B685E] disabled:opacity-40 text-white text-sm font-extrabold transition-colors"
              >
                تحصيل المستحقات إلى الخزينة
              </button>
              <p className="text-xs text-[#6F5C43]">
                الرصيد بيروح الخزينة مرة واحدة وبيتكتب في دفتر<br />
                المملكة تحت «مبيعات السوق العالمي».
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
